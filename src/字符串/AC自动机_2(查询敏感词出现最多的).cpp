#include<bits/stdc++.h>

using namespace std;

//模板原题: 洛谷P3796 Link: https://www.luogu.com.cn/problem/P3796
class ACauto {//AC自动机-字符串多模式匹配
// max occur time query version
private:
    const static int MAXN=1e5+550;//模式串最长长度
    const static int z=27;//字符集大小
    vector<vector<int>>node;//状态节点池,node[u][c]:状态u读入字符c后到达的状态
    vector<int>fail;//fail[u]:节点u的失配指针
    vector<int>idx;//idx[u]:以节点u结尾的字符串编号,编号1-based
    int tot;//非根节点数量
    int id;//编号戳
public:
    vector<int>cnt;//cnt[i]:自动机的第i个模式串出现的次数

    // 初始化自动机
    ACauto() {
        tot=0;
        id=0;
        node.assign(MAXN,vector<int>(z,0));
        fail.assign(MAXN,0);
        idx.assign(MAXN,0);
    }

    void ReACauto() {
        for(int i=0;i<=tot;i++){
            node[i].assign(z,0);
            fail[i]=idx[i]=0;
        }
        tot=0;
        id=0;
        cnt.clear();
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
        idx[u]=++id;
    }

    // 构建自动机
    void build() {
        cnt.assign(id+1,0);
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
                    q.push(node[u][i]);
                }
                else node[u][i]=node[fail[u]][i];
            }
        }
    }

    // 构建自动机的各模式串在文本串text中的出现次数
    void buildCnt(string text) {
        int u=0;
        for(char c:text){
            int v=c-'a';
            u=node[u][v];
            int tmp=u;
            while(tmp){
                if(idx[tmp]) cnt[idx[tmp]]++;
                tmp=fail[tmp];
            }
        }
    }
};

int n;

void solve() {
    ACauto ac;
    vector<string>str(n+1);
    for(int i=1;i<=n;i++){
        cin>>str[i];
        ac.insert(str[i]);
    }
    string t;
    cin>>t;
    ac.build();
    ac.buildCnt(t);
    int mx=0;
    for(int i=1;i<=n;i++) mx=max(mx,ac.cnt[i]);
    cout<<mx<<endl;
    for(int i=1;i<=n;i++){
        if(ac.cnt[i]==mx) cout<<str[i]<<endl;
    }
} 
 
signed main(){
    ios::sync_with_stdio(0);
    cin.tie(nullptr);
    int T=1;
	while(cin>>n&&n) solve();
    return 0;
}