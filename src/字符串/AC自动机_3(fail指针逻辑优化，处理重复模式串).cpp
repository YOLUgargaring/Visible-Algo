#include<bits/stdc++.h>

using namespace std;

//模板原题: 洛谷P5357 Link: https://www.luogu.com.cn/problem/P5357
class ACauto {//AC自动机-字符串多模式匹配
// fail pointer toposort optimized and repeat pattern handling version
private:
    const static int MAXN=2e5+5;//模式串最长长度和
    const static int z=27;//字符集大小
    vector<vector<int>>node;//状态节点池,node[u][c]:状态u读入字符c后到达的状态
    vector<int>fail;//fail[u]:节点u的失配指针
    vector<int>in;//in[u]:节点u被fail指针进入的入度
    int tot;//非根节点数量
    int id;//编号戳
public:
    vector<int>cnt;//cnt[u]:节点u对应的匹配次数
    vector<int>pos;//pos[i]:第i个模式串对应的终点节点

    // 初始化自动机
    ACauto() {
        tot=0;
        id=0;
        node.assign(MAXN,vector<int>(z,0));
        fail.assign(MAXN,0);
        in.assign(MAXN,0);
        cnt.assign(MAXN,0);
        pos.assign(MAXN,0);
    }

    void ReACauto() {
        for(int i=0;i<=tot;i++){
            node[i].assign(z,0);
            fail[i]=in[i]=cnt[i]=0;
        }
        tot=id=0;
        pos.assign(MAXN,0);
    }
    
    // 自动机插入字符串word
    void insert(string word) {
        int u=0;
        for(char c:word){
            int v=c-'a';
            if(!node[u][v]){
                tot++;
                node[u][v]=tot;
            }
            u=node[u][v];
        }
        pos[++id]=u;
    }

    // 构建自动机
    void buildAC() {
        queue<int>q;
        for(int i=0;i<z;i++){
            if(node[0][i]){
                fail[node[0][i]]=0;
                q.push(node[0][i]);
            }
        }
        while(!q.empty()){
            int u=q.front();
            q.pop();
            for(int i=0;i<z;i++){
                if(node[u][i]){
                    fail[node[u][i]]=node[fail[u]][i];
                    in[fail[node[u][i]]]++;
                    q.push(node[u][i]);
                }
                else node[u][i]=node[fail[u]][i];
            }
        }
    }

    // 扫描文本串text,记录节点贡献
    void scan(string text) {
        int u=0;
        for(char c:text){
            int v=c-'a';
            u=node[u][v];
           cnt[u]++;
        }
    }

    // 拓扑排序统计fail树贡献,得出对应节点匹配次数
    void topoSort(){
        queue<int>q;
        for(int i=1;i<=tot;i++){
            if(in[i]==0) q.push(i);
        }
        while(!q.empty()){
            int u=q.front();
            q.pop();
            cnt[fail[u]]+=cnt[u];
            in[fail[u]]--;
            if(in[fail[u]]==0) q.push(fail[u]);
        }
    }

    // 构建匹配文本串为text的AC自动机
    void build(string text){
        buildAC();
        scan(text);
        topoSort();
    }

    // 查询第i个模式串在文本串中的出现次数
    int queryOCC(int i){
        return cnt[pos[i]];
    }
};

void solve() {
    int n;
    cin>>n;
    ACauto ac;
    for(int i=1;i<=n;i++){
        string s;
        cin>>s;
        ac.insert(s);
    }
    string t;
    cin>>t;
    ac.build(t);
    for(int i=1;i<=n;i++) cout<<ac.queryOCC(i)<<endl;
} 
 
signed main(){
    ios::sync_with_stdio(0);
    cin.tie(nullptr);
    int T;
    //cin>>T;
	T=1;
	while(T--) solve();
    return 0;
}