"""Build the offline S65 low-poly variant. Requires C++17 and NumPy only."""
import argparse
import ctypes as ct
import gzip
import json
import pathlib
import struct
import subprocess
import sys
import tempfile
import numpy as np

TYPES={5126:'<f4',5123:'<u2',5125:'<u4'}
RATIO={'link':.18,'rings':.15,'rodbolt':.17,'piston':.30,'plug':.17,
       'guide':.12,'exvalve':.14,'invalve':.14,'spring':.17,'lobe':.22,
       'block':.22,'head':.22,'horn':.24,'bedplate':.28,'frontplate':.21}

def load_cpp(tmp):
    binary=pathlib.Path(tmp).resolve()/'collapse.so'
    subprocess.run(['c++','-std=c++17','-O3','-fPIC',
                    '-dynamiclib' if sys.platform=='darwin' else '-shared',
                    str(pathlib.Path(__file__).with_name('collapse.cpp')),'-o',str(binary)],check=True)
    fn=ct.CDLL(str(binary)).collapse
    fn.argtypes=[ct.c_int,ct.c_void_p,ct.c_int,ct.c_void_p,ct.c_void_p,ct.c_int,ct.c_void_p]
    fn.restype=ct.c_int
    return fn

def read(path):
    data=pathlib.Path(path).read_bytes()
    magic,version,size,jlen,jtype=struct.unpack_from('<4sIII4s',data)
    assert (magic,version,size,jtype)==(b'glTF',2,len(data),b'JSON')
    doc=json.loads(data[20:20+jlen])
    blob=data[28+jlen:]
    assert struct.unpack_from('<I4s',data,20+jlen)==(len(blob),b'BIN\0')
    views=[blob[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in doc['bufferViews']]
    assert len(doc['buffers'])==1 and all(a['bufferView']==i and a.get('byteOffset',0)==0 for i,a in enumerate(doc['accessors']))
    assert all('byteStride' not in v for v in doc['bufferViews'])
    return doc,views

def encode(doc,views):
    blob=bytearray()
    for v,b in zip(doc['bufferViews'],views):
        v.update(byteLength=len(b),byteOffset=len(blob))
        blob.extend(b)
        blob.extend(b'\0'*(-len(blob)%4))
    doc['buffers'][0]['byteLength']=len(blob)
    meta=json.dumps(doc,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    return struct.pack('<4sIII4s',b'glTF',2,len(blob)+len(meta)+28,len(meta),b'JSON')+meta+struct.pack('<I4s',len(blob),b'BIN\0')+blob

def parts(mesh):
    groups={}
    for p in mesh['primitives']:
        a=p['attributes']
        assert p.get('mode',4)==4 and set(a)=={'POSITION','NORMAL'} and 'targets' not in p
        groups.setdefault((a['POSITION'],a['NORMAL']),[]).append(p['indices'])
    return groups.items()

def simplify(fn,pos,normal,arrays,ratio,piston=False):
    # Weld only for topology. Map corners back to their most compatible original
    # split normal after collapse, so no generated shading normal crosses a seam.
    faces=np.concatenate(arrays)
    mat=np.repeat(np.arange(len(arrays),dtype=np.int32),[len(a) for a in arrays])
    xyz,first,weld=np.unique(np.rint(pos.astype(float)*1e7).astype('i4'),axis=0,return_index=True,return_inverse=True)
    weld=weld.ravel()
    xyz=np.ascontiguousarray(pos[first].astype(float)*1.e3)
    wf=np.ascontiguousarray(weld[faces],dtype=np.int32)
    # Keep the six extremal points and avoid a second surface poking through
    # the dark graphite coatings on the pistons.
    roots=np.zeros(len(xyz),dtype='i4')
    roots[xyz.argmin(axis=0)]=1
    roots[xyz.argmax(axis=0)]=1
    if piston:
        roots[(xyz[:,1]<6.90)&(np.hypot(xyz[:,0],xyz[:,2])>45.0)]=1
    count=fn(len(xyz),xyz.ctypes.data,len(wf),wf.ctypes.data,mat.ctypes.data,max(12,round(len(faces)*ratio)),roots.ctypes.data)
    linked=roots[wf]
    mask=(linked[:,0]!=linked[:,1])&(linked[:,0]!=linked[:,2])&(linked[:,1]!=linked[:,2])
    sizes=np.bincount(mat[mask],minlength=len(arrays))
    assert sizes.sum()==count
    if min(sizes)==0:return pos,normal,arrays
    # All welded positions retain only source normals from their own vertices.
    order=np.argsort(weld,kind='stable')
    num=np.bincount(weld)
    offsets=np.cumsum(num)-num
    old=faces[mask].reshape(-1)
    target=linked[mask].reshape(-1)
    best=first[target]
    score=np.einsum('ij,ij->i',normal[old],normal[best])
    for k in range(1,num.max()):
        i=np.where(num[target]>k)[0]
        alt=order[offsets[target[i]]+k]
        s=np.einsum('ij,ij->i',normal[old[i]],normal[alt])
        take=s>score[i]
        best[i[take]]=alt[take]
        score[i[take]]=s[take]
    a,b,c=pos[first[linked[mask]]].astype(float).transpose(1,0,2)
    face=np.cross(b-a,c-a)
    face/=np.linalg.norm(face,axis=1)[:,None]
    dots=np.einsum('ij,ij->i',normal[best],np.repeat(face,3,axis=0))
    # On sharp edges the nearest target can have no suitable smoothing
    # group. Carry over the original normal, keeping the target position.
    retry=(dots<.55)|(score<.55)
    best[retry]=old[retry]
    pairs=np.column_stack([first[target],best])
    used,remap=np.unique(pairs,axis=0,return_inverse=True)
    arrays=np.split(remap.reshape(-1,3),np.cumsum(sizes)[:-1])
    return pos[used[:,0]],normal[used[:,1]],arrays

def build(src,dst):
    assert src.resolve()!=dst.resolve()
    doc,views=read(src)
    def extract(i):
        a=doc['accessors'][i]
        out=np.frombuffer(views[i],TYPES[a['componentType']]).reshape(-1,3)
        assert a['count']==(out.size if a['type']=='SCALAR' else len(out))
        return out
    def assign(i,arr):
        a=doc['accessors'][i]
        if a['type']=='SCALAR':
            a.update(componentType=5123 if arr.max()<65535 else 5125,count=arr.size)
            arr=arr.reshape(-1,1)
        else:a['count']=len(arr)
        if 'min' in a:a['min']=arr.min(axis=0).tolist()
        if 'max' in a:a['max']=arr.max(axis=0).tolist()
        views[i]=arr.astype(TYPES[a['componentType']],copy=False).tobytes()
    unique=drawn=original=0
    modified=set()
    with tempfile.TemporaryDirectory() as tmp:
        fn=load_cpp(tmp)
        for mesh_id,mesh in enumerate(doc['meshes']):
            name=mesh['name']
            copies=sum(n.get('mesh')==mesh_id for n in doc['nodes'])
            before=after=0
            for (v,n),idx in parts(mesh):
                assert not modified.intersection([v,n,*idx])
                modified.update([v,n,*idx])
                pos,normal=extract(v),extract(n)
                arrays=[extract(i) for i in idx]
                assert len(pos)==len(normal) and all(a.max()<len(pos) for a in arrays)
                before+=sum(map(len,arrays))
                ratio=RATIO.get(name,.18)
                detail=v>=doc.get('extras',{}).get('s65LabDetail',{}).get('base',[1<<30])[0]
                if detail:ratio=1.0 if name=='piston' else .42
                pos,normal,arrays=simplify(fn,pos,normal,arrays,ratio,name=='piston' and not detail)
                assign(v,pos)
                assign(n,normal)
                for i,a in zip(idx,arrays):assign(i,a)
                after+=sum(map(len,arrays))
            print('%14s %6d -> %6d *%3d = %6d'%(name,before,after,copies,after*copies),flush=True)
            unique+=after
            drawn+=after*copies
            original+=before*copies
    extra=doc.setdefault('extras',{})
    extra.update(uniqueTriangles=unique,drawnTriangles=drawn)
    extra.pop('s65LabDetail',None)  # offsets used to undo original detail pass are now obsolete
    out=encode(doc,views)
    dst.write_bytes(out)
    print('Unique',unique,'Drawn',original,'->',drawn,'Bytes',len(out),'gzip',len(gzip.compress(out,mtime=0)))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=pathlib.Path)
    parser.add_argument('output',type=pathlib.Path)
    args=parser.parse_args()
    build(args.source,args.output)
