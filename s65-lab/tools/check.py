"""Run after lite.py to compare an S65 GLB and its compact version."""
import sys
import numpy as np
from lite import read,parts,TYPES
def meshinfo(doc,views,v,n,idx):
    def arr(i):
        a=doc['accessors'][i]
        t=np.frombuffer(views[i],dtype=TYPES[a['componentType']])
        assert len(t)==a['count']*(3 if a['type']=='VEC3' else 1)
        return t.reshape(-1,3)
    pos=arr(v).astype(float)
    normal=arr(n).astype(float)
    assert np.isfinite(pos).all() and np.isfinite(normal).all()
    lengths=np.linalg.norm(normal,axis=1)
    assert np.allclose(lengths,1,atol=.001), (lengths.min(),lengths.max())
    faces=np.concatenate([arr(i) for i in idx])
    assert faces.max()<len(pos) and faces.min()>=0
    _,weld=np.unique(np.rint(pos*1e7).astype('i4'),axis=0,return_inverse=True)
    wf=weld.ravel()[faces]
    ordered=np.sort(wf,axis=1)
    dup=len(ordered)-len(np.unique(ordered,axis=0))
    edges=wf[:,[0,1,1,2,2,0]].reshape(-1,2)
    _,cnt=np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
    bnd=np.count_nonzero(cnt==1)
    multi=np.count_nonzero(cnt>2)
    a,b,c=pos[faces].transpose(1,0,2)
    cross=np.cross(b-a,c-a)
    norm=np.linalg.norm(cross,axis=1)
    assert np.all(norm>0), ('degenerate',v)
    f_norm=cross/norm[:,None]
    agreement=np.einsum('ij,ikj->ik',f_norm,normal[faces])
    inverted=np.count_nonzero(agreement.mean(axis=1)<-1e-3)
    return {'area':norm.sum()/2,'volume':np.einsum('ij,ij->',cross,a)/6,'bounds':np.array([pos.min(axis=0),pos.max(axis=0)]),'duplicate':dup,'edges':bnd,'bad':multi,'inv':inverted,'size':len(faces),'positions':np.column_stack([pos,normal])}

def check(a,b):
    x,views=read(a)
    y,simplified=read(b)
    for k in x.keys()-{'extras','accessors','bufferViews','buffers'}:
        assert x[k]==y[k],k
    assert len(x['accessors'])==len(y['accessors'])==len(x['bufferViews'])==len(y['bufferViews'])
    geometry=set()
    max_bound=0;max_area=0
    areas=np.zeros(2);face_total=np.zeros(2)
    for m in x['meshes']:
        for (v,n),idx in parts(m):
            geometry.update([v,n,*idx])
            first=meshinfo(x,views,v,n,idx)
            last=meshinfo(y,simplified,v,n,idx)
            for name in ['duplicate','bad','edges','inv']:
                assert first[name]==last[name],(m['name'],name,first[name],last[name])
            for cols in [slice(0,3),slice(3,6)]:
                assert set(map(tuple,last['positions'][:,cols])).issubset(set(map(tuple,first['positions'][:,cols])))
            error=np.max(np.abs(first['bounds']-last['bounds']))*1000
            assert error == 0, (m['name'],error)
            max_bound=max(max_bound,error)
            area=100*(1-last['area']/first['area'])
            max_area=max(max_area,abs(area))
            vol=100*(1-last['volume']/first['volume']) if abs(first['volume'])>1e-14 else 0
            areas+=[first['area'],last['area']]
            face_total+=[first['size'],last['size']]
            print('%14s #%4d area %+5.2f%% volume %+6.2f%% bbox %.3f mm inverted %d/%d'%(m['name'],v,area,vol,error,first['inv'],last['inv']))
    for i in range(len(views)):
        if i not in geometry:assert x['accessors'][i]==y['accessors'][i] and views[i]==simplified[i],i
    for i,v in enumerate(y['bufferViews']):
        assert v['byteOffset']%4==0 and v.get('target')==x['bufferViews'][i].get('target')
    print('Animation and layout verified. Area total',areas, 'area delta %',100*(1-areas[1]/areas[0]),'max area %',max_area,'max bbox mm',max_bound,'triangles',face_total)
if __name__=='__main__':check(*sys.argv[1:])
