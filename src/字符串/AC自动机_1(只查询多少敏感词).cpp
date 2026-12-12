#include<bits/stdc++.h>

using namespace std;

//模板原题: 洛谷P3808 Link: https://www.luogu.com.cn/problem/P3808
class ACauto {//AC自动机-字符串多模式匹配
// only occur kinds query version
private:
    const static int MAXN=1e6+5;//模式串最长长度和
    const static int z=27;//字符集大小
    vector<vector<int>>node;//状态节点池,node[u][c]:状态u读入字符c后到达的状态
    vector<int>fail;//fail[u]:节点u的失配指针
    vector<int>end;//end[u]:以节点u结尾的字符串数个数
    int tot;//非根节点数量
public:
    // 初始化自动机
    ACauto() {
        tot=0;
        node.assign(MAXN,vector<int>(z,0));
        fail.assign(MAXN,0);
        end.assign(MAXN,0);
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
        end[u]++;
    }

    // 构建自动机
    void build() {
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

    // 查询自动机中的模式串有多少种在文本串text中出现过
    int query(string text) {
        int u=0;
        int res=0;
        for(char c:text){
            int v=c-'a';
            u=node[u][v];
            int tmp=u;
            while(tmp!=0&&end[tmp]!=-1){
                res+=end[tmp];
                end[tmp]=-1;
                tmp=fail[tmp];
            }
        }
        return res;
    }
};

void solve() {
    int n;
    cin>>n;
    ACauto ac;
    for(int i=0;i<n;i++){
        string s;
        cin>>s;
        ac.insert(s);
    }
    ac.build();
    string t;
    cin>>t;
    cout<<ac.query(t);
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