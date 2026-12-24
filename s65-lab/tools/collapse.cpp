// Offline endpoint QEM simplifier. Each retained position is an original vertex.
#include <algorithm>
#include <array>
#include <cmath>
#include <limits>
#include <vector>

struct V {
    double x, y, z;
    V operator-(V b) const { return {x-b.x,y-b.y,z-b.z}; }
    double dot(V b) const { return x*b.x+y*b.y+z*b.z; }
    V cross(V b) const { return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x}; }
    double square() const { return dot(*this); }
};

struct Q {
    double val[10]={};
    void add(V n, V p){
        double norm=std::sqrt(n.square());
        if(norm < 1.e-14) return;
        double a[]={n.x/norm,n.y/norm,n.z/norm,-n.dot(p)/norm};
        int k=0;
        for(int i=0;i<4;++i)for(int j=i;j<4;++j)val[k++]+=a[i]*a[j]*std::sqrt(norm);
    }
    void merge(const Q& q){for(int i=0;i<10;++i)val[i]+=q.val[i];}
    double cost(V p) const {
        double x=p.x,y=p.y,z=p.z;
        return std::max(0.,x*x*val[0]+2*x*(y*val[1]+z*val[2]+val[3])+y*y*val[4]+2*y*(z*val[5]+val[6])+z*z*val[7]+2*z*val[8]+val[9]);
    }
};
struct Face { int i[3]; V normal; };
struct Edge {
    int a,b,material;
    double cost;
    bool operator<(const Edge& e)const {return a!=e.a ? a<e.a : b<e.b;}
};

extern "C" int collapse(int nv, const double *xyz, int nf, const int *index, const int *material, int target, int *root) {
    std::vector<V> p(nv);
    std::vector<Q> q(nv);
    std::vector<Face> faces(nf);
    std::vector<int> active(nf);
    std::vector<std::vector<int>> adj(nv);
    std::vector<char> locked(nv),busy(nv);
    for(int i=0;i<nv;++i){
        p[i]={xyz[3*i],xyz[3*i+1],xyz[3*i+2]};
        locked[i]=(root[i]!=0);
        root[i]=i;
    }
    for(int j=0;j<nf;++j){
        Face& f=faces[j];
        for(int k=0;k<3;++k)f.i[k]=index[3*j+k];
        V a=p[f.i[0]],b=p[f.i[1]],c=p[f.i[2]];
        f.normal=(b-a).cross(c-a);
        for(int v:f.i)q[v].add(f.normal,a);
        active[j]=j;
    }
    std::vector<Edge> edges;
    edges.reserve(3*nf);
    // Keep material borders, open edges and nonmanifold edges fixed.
    for(int j:active){
        auto& f=faces[j];
        for(int k=0;k<3;++k){
            int a=f.i[k],b=f.i[(k+1)%3];
            edges.push_back({std::min(a,b),std::max(a,b),material[j],0});
        }
    }
    std::sort(edges.begin(),edges.end());
    for(size_t k=0;k<edges.size();){
        size_t end=k+1;
        const auto& e=edges[k];
        while(end<edges.size() && e.a==edges[end].a && e.b==edges[end].b)++end;
        if(end!=k+2 || edges[k+1].material!=e.material)locked[e.a]=locked[e.b]=1;
        k=end;
    }
    auto cost=[&](int u,int v){
        return locked[u]?std::numeric_limits<double>::infinity():
            q[u].cost(p[v])+q[v].cost(p[v])+0.001*(p[u]-p[v]).square();
    };
    std::vector<int> seen(nv,-1),common(nv,-1);
    int stamp=0;
    auto legal=[&](int u,int v){
        if(locked[u] || (adj[u].size()<=3 && adj[v].size()<=3)) return false;
        ++stamp;
        int shared=0; double old_area=0,new_area=0;
        for(int j:adj[u]){
            auto& f=faces[j];
            V a[3];
            bool remove=false;
            for(int k=0;k<3;k++){
                int x=f.i[k];seen[x]=stamp;
                remove|=x==v;
                a[k]=p[x==u?v:x];
            }
            auto r=f.i; old_area+=std::sqrt((p[r[1]]-p[r[0]]).cross(p[r[2]]-p[r[0]]).square());
            if(remove){++shared;continue;}
            V n=(a[1]-a[0]).cross(a[2]-a[0]);
            double dot=n.dot(f.normal);new_area+=std::sqrt(n.square());
            if(dot<=0 || dot*dot<0.58*n.square()*f.normal.square())return false;
        }
        if(new_area>old_area*1.16 || new_area<old_area*.78)return false;
        if(shared!=2)return false;
        int cnt=0;
        for(int j:adj[v])for(int x:faces[j].i)if(x!=v && x!=u && seen[x]==stamp && common[x]!=stamp){
            common[x]=stamp; ++cnt;
        }
        return cnt==2;
    };
    while((int)active.size()>target){
        std::fill(busy.begin(),busy.end(),0);
        for(auto &a:adj)a.clear();
        edges.clear();
        for(int j:active){
            auto& f=faces[j];
            for(int k=0;k<3;k++){
                int a=f.i[k],b=f.i[(k+1)%3];
                adj[a].push_back(j);
                if(a>=b || (locked[a] && locked[b]))continue;
                double c=cost(a,b),d=cost(b,a);
                if(d<c)std::swap(a,b);
                edges.push_back({a,b,0,std::min(c,d)});
            }
        }
        std::sort(edges.begin(),edges.end(),[](const Edge& a,const Edge& b){
            return a.cost==b.cost?a<b:a.cost<b.cost;
        });
        int done=0;
        for(const auto& e:edges){
            int u=e.a,v=e.b;
            if(busy[u] || busy[v])continue;
            if(!legal(u,v))continue;
            root[u]=v;
            q[v].merge(q[u]);
            for(int x:{u,v})for(int j:adj[x])for(int k:faces[j].i)busy[k]=1;
            done++;
            if((int)active.size()-2*done<=target)break;
        }
        if(!done)break;
        size_t count=0;
        for(int j:active){
            auto& f=faces[j];
            for(int& x:f.i)x=root[x];
            if(f.i[0]!=f.i[1] && f.i[1]!=f.i[2] && f.i[2]!=f.i[0])active[count++]=j;
        }
        active.resize(count);
    }
    for(int j=0;j<nv;++j)while(root[j]!=root[root[j]])root[j]=root[root[j]];
    return (int)active.size();
}
