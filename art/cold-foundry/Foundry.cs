// Cold Foundry | original 32 px artwork. Integer raster throughout.
// The only external inputs are the map and the reference filename/size contract.
using System;
using System.IO;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Drawing.Text;


public static class Foundry {
    const int K=0x171c1e, Deep=0x252d31, Rail=0x404c50, Grey=0x66767a,
        Edge=0x98a5a1, Shine=0xdce0c7, Teal=0x3ec6b7, Mint=0xafffe0,
        Jade=0x216c69, Amber=0xe97c32, Red=0xcc4739, Gold=0xd2a03c;
    static readonly int[] steel={K,Deep,Rail,Grey,Edge,Shine};
    static readonly int[] red={K,0x55272a,0x8e302b,Red,0xec6b4c,0xffac78};
    static readonly int[] gold={K,0x543d24,0x916329,Gold,0xf0c45a,0xffe399};
    static readonly int[] rust={K,0x602f20,0xa84b22,Amber,0xffa646,0xffd686};
    static readonly int[] aqua={K,0x183e41,Jade,Teal,0x78e4c9,Mint};
    static string root;
    static Bitmap b;
    static Bitmap[] tiles=new Bitmap[80];
    static Dictionary<string,Bitmap> sprites=new Dictionary<string,Bitmap>();
    static Random gen;
    static int R(int n){return gen.Next(n);}
    static int Clamp(int x){return Math.Max(0,Math.Min(255,x));}
    static int Val(int c,int d){return Clamp((c>>16&255)+d)*65536+Clamp((c>>8&255)+d)*256+Clamp((c&255)+d);}
    static Color C(int c,int a=255){return Color.FromArgb(a,c>>16&255,c>>8&255,c&255);}
    static Bitmap Start(int w=32,int h=32){return b=new Bitmap(w,h,PixelFormat.Format32bppArgb);}
    static void P(int x,int y,int c,int a=255){
        if(x>=0&&y>=0&&x<b.Width&&y<b.Height) b.SetPixel(x,y,C(c,a));
    }
    static void Box(int x,int y,int w,int h,int c,int a=255){
        for(int j=y;j<y+h;j++) for(int i=x;i<x+w;i++) P(i,j,c,a);
    }
    static void Line(int x,int y,int u,int v,int c){
        int n=Math.Max(1,Math.Max(Math.Abs(x-u),Math.Abs(y-v)));
        for(int i=0;i<=n;i++) P(x+(int)Math.Round((u-x)*i/(double)n),y+(int)Math.Round((v-y)*i/(double)n),c);
    }
    static void PathPx(int c,params int[] pts){
        for(int i=2;i<pts.Length;i+=2) Line(pts[i-2],pts[i-1],pts[i],pts[i+1],c);
    }
    static void Plate(int x,int y,int w,int h,int[] pal){
        Box(x,y,w,h,pal[0]); Box(x+1,y+1,w-2,h-2,pal[1]);
        Box(x+1,y+1,w-3,h-3,pal[4]); Box(x+2,y+2,w-4,h-4,pal[3]);
        Box(x+2,y+h-3,w-4,1,pal[2]); Box(x+1,y+1,Math.Min(4,w-3),1,pal[5]);
    }
    static void Bolt(int x,int y,int top=Edge,int bottom=Deep){
        Box(x,y,2,2,bottom); P(x,y,top);
    }
    static void Put(Bitmap src,int x,int y,int rot=0){
        Bitmap img=src;
        if(rot!=0){img=(Bitmap)src.Clone();img.RotateFlip((RotateFlipType)rot);}
        using(Graphics g=Graphics.FromImage(b)){g.DrawImageUnscaled(img,x,y);}
        if(rot!=0) img.Dispose();
    }
    static Bitmap Scale(Bitmap src,int k){
        Bitmap img=new Bitmap(src.Width*k,src.Height*k);
        using(Graphics g=Graphics.FromImage(img)){
            g.InterpolationMode=InterpolationMode.NearestNeighbor;
            g.PixelOffsetMode=PixelOffsetMode.Half;
            g.DrawImage(src,new Rectangle(0,0,img.Width,img.Height),0,0,src.Width,src.Height,GraphicsUnit.Pixel);
        }
        return img;
    }
    static void Save(Bitmap img,string file){img.Save(Path.Combine(root,file+".png"),ImageFormat.Png);}
    static void Sprite(string name){sprites.Add(name,b);Save(b,"sprites/"+name);}

    // Low-frequency, toroidal mottling under a sparse, chipped surface.
    static int[,] field=new int[32,32];
    static void Base(){
        gen=new Random(381);
        foreach(int size in new[]{16,8,4,2}){
            int n=32/size; int[,] a=new int[n,n];
            for(int j=0;j<n;j++)for(int i=0;i<n;i++) a[i,j]=R(13)-6;
            for(int y=0;y<32;y++)for(int x=0;x<32;x++){
                int i=x/size,j=y/size,u=(i+1)%n,v=(j+1)%n;
                int s=x%size,t=y%size;
                field[x,y]+=((a[i,j]*(size-s)+a[u,j]*s)*(size-t)+(a[i,v]*(size-s)+a[u,v]*s)*t)/(size*size);
            }
        }
        for(int y=0;y<32;y++)for(int x=0;x<32;x++) field[x,y]+=R(7)-3;
    }
    static void Floor(int id=0){
        gen=new Random(81+id);
        for(int y=0;y<32;y++)for(int x=0;x<32;x++){
            int margin=Math.Min(Math.Min(x,31-x),Math.Min(y,31-y));
            int strength=(id==3||id==4||id==5)?Math.Min(6,margin):0;
            int local=field[(x+id*9)%32,(y+id*13)%32];
            P(x,y,Val(0x807e6b,((8-strength)*field[x,y]+strength*local)/8));
        }
        for(int i=0;i<16;i++){
            int x=R(30)+1,y=R(30)+1;
            Box(x,y,1+R(2),1,Val(0x807e6b,R(2)==0?-12:10));
            if(i%5==1) P(x,y+1,0x96917b);
        }
        if(id==3){
            PathPx(0x707060,6,18,9,16,12,16,17,11,21,11,23,9);
            PathPx(0x777566,12,17,14,19,14,22,17,25);
            Box(9,17,3,1,0x8e8b76); Box(18,12,3,1,0x8e8b76);
        }
        if(id==4)for(int i=0;i<7;i++){
            int x=6+R(17),y=8+R(14);
            Box(x,y,2+R(2),2,0x676758); Box(x,y,2,1,0xa09a81);
        }
        if(id==5)for(int i=0;i<5;i++)for(int x=0;x<=16;x+=16){
            int y=7+4*i,xx=8+x-i;
            if(i+x!=17&&i+x!=3) Box(xx,y,4,2,0x797765); Box(xx,y+2,3,1,0x85826f);
        }
    }
    static void Debris(bool crater){
        if(crater)for(int y=1;y<31;y++)for(int x=1;x<31;x++){
            double d=Math.Sqrt((x-15)*(x-15)+1.55*(y-16)*(y-16))+field[x,y]*.21+R(3)*.35;
            if(d<13)P(x,y,Val(d<7?0x3d3b32:d<10?(x+y>33?0x726554:0x514c41):d<11.5?0x998e72:0x696453,field[x,y]));
        }
        for(int i=0;i<(crater?18:32);i++){
            int x=3+R(24),y=5+R(21),w=1+R(crater?2:5),h=1+R(3);
            if(crater&&Math.Abs(x-16)+Math.Abs(y-16)<11)continue;
            int c=crater||R(2)==0?0x827864:0xa26b50;
            Box(x+1,y+1,w,h,0x555044);Box(x,y,w,h,Val(c,-30));Box(x,y,w,1,Val(c,27));
        }
    }
    static void Bush(int seed){
        gen=new Random(seed);
        int[] leaf={0x242f2a,0x334331,0x45573a,0x637341,0x829150,0xa2a961};
        for(int i=0;i<70;i++){
            int x=3+R(25),y=3+R(25);
            if(Math.Abs(x-16)+Math.Abs(y-16)>20)continue;
            Box(x-2,y,7,5,leaf[0]);Box(x-3,y-2,7,5,leaf[1]);
        }
        for(int i=0;i<80;i++){
            int x=3+R(25),y=3+R(25);
            if(Math.Abs(x-16)+Math.Abs(y-16)>19)continue;
            int s=(x+y>35?1:2)+R(2);
            Box(x-2,y,5,3,leaf[s-1]);Box(x-1,y-2,4,4,leaf[s]);Box(x-2,y-1,4,2,leaf[s+1]);Box(x-1,y-2,2,1,leaf[s+2]);
        }
    }
    // Extents are exclusive. All materials share the same elevation and
    // footprint, so any two wall materials can meet on any joined edge.
    static void Wall(int m,bool brick,int damage=0){
        Floor();
        int l=(m&8)>0?0:1,r=(m&2)>0?32:31,t=(m&1)>0?0:1,d=(m&4)>0?32:27;
        gen=new Random(brick?77:22);
        int[] clay={0x9e6750,0xaa7257,0x94634f,0xa46e55,0x986552};
        for(int y=0;y<32;y++)for(int x=0;x<32;x++){
            int v=field[x,y],col;
            if(brick){
                int j=(y+5)%8,k=(x+((y+5)/8%2)*8+4)%16;
                col=clay[(((y+5)/8%4)*3+((x+((y+5)/8%2)*8+4)/16)%2)%clay.Length];
                if(j==0||k==0) col=0x503b33;
                else if(j==1||k==1)col=Val(col,26);
                else if(j==7||k==15)col=Val(col,-22);
                if(R(21)==0) col=Val(col,-18);
            }else{
                col=0x58676b;
                // Offset lap joints inside a continuous plate run.
                if(y==15||y==5)col=0x384549;
                else if(y==16||y==6)col=0x778484;
                else if(x==(y>5&&y<15?7:23))col=0x39464a;
                else if(x==(y>5&&y<15?8:24))col=0x758384;
                if(y>15||y<5)col=Val(col,-4);
            }
            if(x>=l&&x<r&&y>=t&&y<d)P(x,y,Val(col,v));
        }
        if(!brick){
            foreach(int x in new[]{4,10})Bolt(x,11);
            foreach(int x in new[]{20,26})Bolt(x,19);
            Box(15,9,6,1,0x687779); Box(14,10,2,1,0x4b585b);
            Box(8,24,4,1,0x465558); P(10,25,0x738080);
        }
        int hi=brick?0xd39568:0x9eaaa5,mid=brick?0x855640:0x455256,lo=brick?0x533a30:0x2b353a;
        if(d<32){
            Box(l,d,r-l,4,lo);Box(l,d,r-l,1,mid);Box(l,d+3,r-l,1,K);
            Box(l==0?0:2,31,l==0?32:30,1,0x49493e);
            if(brick) {Box(12,27,1,3,0x332a26);Box(28,27,1,3,0x332a26);}
            else {Box(23,27,1,3,K);Box(24,27,1,2,Rail);}
            Box(l,d-1,r-l,1,lo);
        }
        if(r<32){Box(r-2,t,1,d-t,mid);Box(r-1,t,1,d-t,lo);Box(r,t,1,(d<32?31:d)-t,K);}
        if(l>0){Box(0,t,1,(d<32?31:d)-t,K);Box(l,t,1,d-t,hi);}
        if(t>0){Box(0,0,32,1,K);Box(l,1,r-l,1,hi);}
        if(damage>0){
            PathPx(0x392c27,16,1,14,6,17,9,14,14,17,16,13,22,13,24,10,28);
            PathPx(0x392c27,15,14,21,14,26,10);
            if(damage>1){
                PathPx(K,1,12,6,15,10,15,16,19,22,19,27,24,30,24);
                PathPx(K,21,15,20,10,24,5,24,1);
                for(int i=0;i<28;i++){
                    int x=9+R(12),y=9+R(11);Box(x,y,4,3,R(2)==0?0x47312a:0x302a27);
                    Box(x,y+2,2,1,0x885640);
                }
            }
        }
    }

    static void Terrain(int m,bool ice){
        Floor();
        for(int y=0;y<32;y++)for(int x=0;x<32;x++){
            int v=field[x,y],col=ice?0x9ab8bb:0x345868;
            if(ice) v+=((x+y*2)%32<6?6:0);
            else v+=field[(x/2+y*3)%32,y]/2;
            P(x,y,Val(col,v));
        }
        if(ice){
            PathPx(0x688d9a,2,19,10,16,13,16,18,11,26,8);
            PathPx(0xd1e4dc,3,20,10,17,14,17,19,12,26,9);
            PathPx(0x789da7,14,17,16,18,16,21,21,25);
            PathPx(0xc0d9d4,6,9,10,7,13,7);
            Box(24,18,4,1,0xc0d9d4);
        }else{
            for(int i=0;i<14;i++){
                int x=R(32),y=R(32),w=R(7)+3;
                for(int j=0;j<w;j++)P((x+j)%32,y,i%3==0?0x497986:0x284959);
                if(i%4==0)Box(x+2,(y+1)%32,3,1,0x67939a);
            }
        }
        for(int y=0;y<32;y++)for(int x=0;x<32;x++){
            int a=Math.Min((m&1)>0?33:y,(m&8)>0?33:x);
            int z=Math.Min((m&2)>0?33:31-x,(m&4)>0?33:31-y);
            int d=Math.Min(a,z);
            if(d<=3){
                int c=ice?0xc2ded9:0x497886;
                if(d==0)c=0x47493f;
                if(d==1)c=a<z?0x303d3f:0x736f5b;
                if(d==2)c=a<z?(ice?0x577480:0x223843):(ice?0xd4e7de:0x71928b);
                if(d==3&&a<z)c=ice?0x74949e:0x284652;
                P(x,y,Val(c,field[x,y]*2));
            }
        }
    }
    static void Atlas(){
        Base();
        for(int i=0;i<80;i++){
            Start();
            if(i==1||i==2) Wall(0,i==1);
            else if(i<8){Floor(i);if(i>5)Debris(i==7);}
            else if(i<40)Wall((i-8)%16,i>=24);
            else if(i<42)Wall(0,true,i-39);
            else if(i<44){Floor();Bush(i);}
            else if(i>=48)Terrain(i%16,i>=64);
            tiles[i]=b;
        }
        Start(256,320);
        for(int i=0;i<80;i++)Put(tiles[i],(i%8)*32,(i/8)*32);
        Save(b,"tiles");
    }

    // Vehicles share a low running gear. Silhouette changes come from track
    // width, track lead, fender length, and the shape of the armour above it.
    static int[] Paint(string unit){return unit=="ally"||unit=="player"?gold:red;}
    static void Hull(string unit,int frame){
        Start();
        bool h=unit=="heavy",s=unit=="ally",e=unit=="enemy";
        int[] p=Paint(unit);
        int outer=h?1:s?6:e?5:3,tw=h?7:s?4:5,y0=h?3:s?5:e?6:5,y1=h?30:s?28:29;
        int inset=outer+tw-1;
        Box(inset-1,8,34-2*inset,19,K);
        foreach(int x in new[]{outer,32-outer-tw}){
            Box(x,y0,tw,y1-y0,K);
            Box(x+1,y0+1,tw-2,y1-y0-2,Deep);
            for(int y=y0+1+frame*2;y<y1-1;y+=4){
                Box(x+1,y,tw-2,1,0x78807b); P(x+1,y,Edge);
                if(y+1<y1-1)Box(x+1,y+1,tw-2,1,0x464e4e);
                if(y+2<y1-1)Box(x+1,y+2,tw-2,1,K);
            }
        }
        int nose=h?4:e?8:s?7:7,tail=s?26:28;
        Plate(inset,nose,32-2*inset,tail-nose,p);
        Box(inset+2,nose+3,28-inset*2,2,p[2]);
        Box(13,nose+2,6,2,p[1]);Box(14,nose+2,4,1,Deep);
        foreach(int x in new[]{inset+1,29-inset})Box(x,nose+1,2,1,Shine);
        if(h){
            Plate(1,3,30,6,steel);Box(4,5,24,2,p[3]);
            Box(14,4,4,4,Rail);
        }
        // Long, narrow skirts on the player. Enemy has short shoulder blocks.
        int w=h?4:e?3:s?2:2;
        foreach(int x in new[]{inset-w+1,31-inset}){
            int y=e?10:s?12:h?9:7;
            Box(x,y,w,e?10:s?9:h?16:21,p[1]);
            Box(x,y,w-1,e?9:s?8:h?15:20,p[3]);
            Box(x,y,w-1,2,p[4]);
            if(!s)Box(x,y+5,w,1,p[2]);
            if(e)Box(x,22,w,3,p[2]);
        }
        Box(11,tail-6,10,5,p[1]);
        for(int j=tail-6;j<tail-2;j+=2)Box(12,j,8,1,Deep);
        Box(11,tail-2,10,1,p[2]);
        Box(10,10,12,12,p[1]);Box(11,11,10,10,Deep);
        Box(12,12,8,8,Rail);Box(13,13,6,6,K);
        if(!h&&!s&&!e){Box(6,23,2,2,Shine);Box(24,23,2,2,Shine);}
        if(s){Box(9,7,2,3,Shine);Box(21,7,2,3,Shine);}
        Sprite(unit+"-hull"+(frame>0?"-2":""));
    }
    static void Turret(string unit){
        Start();
        bool h=unit=="heavy",s=unit=="ally",e=unit=="enemy";
        int[] p=Paint(unit);
        int w=h?18:s?10:e?12:14,x=16-w/2,y=h?10:s?12:e?11:11,ht=h?14:s?10:e?12:12;
        int bw=h?8:s||e?4:6;
        Box(x+1,y+2,w,ht,K,118);
        Box(16-bw/2,0,bw,13,K);
        Box(17-bw/2,1,bw-2,11,Rail);
        Box(17-bw/2,1,h?2:1,11,Shine);
        if(!s){
            int m=h?8:6;
            Box(16-m/2,0,m,4,K);Box(17-m/2,1,m-2,2,Grey);
            Box(17-m/2,1,1,2,Shine);
        }
        if(!e)Plate(15-bw/2,y-2,bw+2,6,p);
        if(e){Plate(x+2,y-2,w-4,9,p);Plate(x,y+2,w,ht-2,p);}
        else Plate(x,y,w,ht,p);
        if(h){
            Box(x+2,11,2,10,p[2]);Box(x+w-4,11,2,10,p[2]);
            Box(12,12,8,8,p[1]);Box(13,13,6,6,p[2]);Box(13,13,6,1,p[4]);
            Box(14,14,4,4,Rail);Box(14,14,4,1,Edge);
        }else if(s){
            // Two light bands on a narrow scout.
            Box(13,14,6,1,Shine);Box(13,17,6,1,Shine);
        }else if(e){
            Box(13,15,6,5,p[2]);Box(14,15,4,4,p[1]);Box(14,15,4,1,p[5]);
            Box(14,16,4,2,p[3]);Box(19,15,1,5,p[4]);
        }else{
            // The ivory chevron is visible even with the turret turned sideways.
            for(int i=0;i<4;i++){Box(15-i,13+i,2,3,0xffedb5);Box(15+i,13+i,2,3,0xffedb5);}
            Box(12,20,8,1,p[2]);
        }
        Sprite(unit+"-turret");
    }
    static void Vehicles(){
        foreach(string u in new[]{"player","ally","enemy","heavy"}){Hull(u,0);Hull(u,1);Turret(u);}
        Start();Box(5,7,23,23,K,105);Box(7,8,19,21,K,132);Sprite("tank-shadow");
        Start();Plate(3,3,26,26,steel);
        Plate(5,5,22,22,new[]{K,Deep,Rail,0x465659,Grey,Edge});
        foreach(int x in new[]{2,24})foreach(int y in new[]{2,24}){Plate(x,y,6,6,steel);Bolt(x+2,y+2,Shine,K);}
        foreach(int x in new[]{6,23}){Box(x,7,3,18,K);Box(x,8,2,15,red[2]);Box(x,8,2,4,red[4]);}
        Box(10,10,12,13,K);Sprite("turret-base");
        Start();Put(sprites["turret-base"],0,0);Put(sprites["enemy-turret"],0,0);Sprite("enemy-gun");
    }
    static void Props(){
        // Orange upright drum with two hoops and a small recessed bung.
        Start();Box(8,9,19,19,K,92);
        for(int j=0;j<20;j++){
            int side=j<3||j>16?3:j<5||j>14?1:0;
            Box(7+side,5+j,18-2*side,1,K);
            if(j>0&&j<19)Box(8+side,5+j,16-2*side,1,rust[1]);
        }
        Box(8,10,16,11,rust[2]);Box(10,11,10,12,Amber);Box(11,11,2,12,rust[4]);
        foreach(int y in new[]{14,19}){
            Box(7,y,18,2,K);Box(8,y,15,1,Rail);Box(10,y,4,1,Edge);
        }
        Box(9,7,14,5,rust[4]);Box(11,6,10,7,rust[4]);Box(9,12,14,1,rust[1]);
        Box(11,8,10,4,Amber);Box(17,8,4,3,rust[1]);Box(18,9,2,1,K);
        Box(11,6,6,1,rust[5]);Sprite("barrel");
        for(int i=0;i<2;i++){
            bool on=i>0;
            Start();
            foreach(int x in new[]{1,27}){
                Plate(x,3,4,26,steel);Box(x+1,7,2,18,Deep);
                Box(x+1,9,2,14,on?Teal:Jade);
            }
            if(!on){
                foreach(int x in new[]{4,16}){
                    Plate(x,3,12,26,steel);Box(x+2,6,8,18,Deep);
                    Box(x+3,7,6,16,Rail);
                    for(int j=0;j<3;j++){
                        int y=9+j*5;
                        for(int k=0;k<6;k++)Box(x+3+k,y+(x==4?k:5-k)/2,1,2,0xa9a889);
                    }
                    Box(x+2,25,8,2,Jade);Box(x+3,25,6,1,Mint);
                }
            }else{
                foreach(int x in new[]{7,13,19}){Box(x,5,4,2,Jade);Box(x,25,4,2,Jade);}
            }
            foreach(int x in new[]{0,26})foreach(int y in new[]{2,23}){
                Plate(x,y,6,7,steel);Box(x+1,y+2,4,3,Jade);Box(x+1,y+2,4,2,on?Mint:Teal);
            }
            Sprite(on?"door-open":"door-closed");
            Start();Box(6,7,23,23,K,80);Plate(4,4,24,24,steel);
            Box(6,6,20,20,K);Box(7,7,18,18,on?Teal:Jade);
            Box(9,8,14,16,Deep);
            Box(11,10,10,12,K);
            int sy=on?9:16;
            Plate(10,sy,12,7,aqua);Box(12,sy+2,8,2,on?Mint:Teal);
            Box(13,on?19:11,6,2,on?Mint:Jade);
            Sprite(on?"switch-on":"switch-off");
            for(int j=0;j<2;j++){
                Start();int[] p=j==1?red:gold;
                Box(9,10,16,16,K,90);
                foreach(int x in new[]{6,21}){Box(x,13,5,6,K);Box(x+1,14,3,4,Rail);}
                foreach(int y in new[]{6,21}){Box(13,y,6,5,K);Box(14,y+1,4,3,Rail);}
                Plate(8,8,16,16,steel);Box(10,10,12,12,K);
                Box(11,11,10,10,p[2]);Box(11,11,10,1,p[4]);
                Box(13,13,6,6,p[1]);Box(14,14,4,4,on?p[5]:p[3]);
                if(on){Box(13,13,6,6,p[4]);Box(14,14,4,4,0xfffbc3);}
                Sprite((j==1?"enemy-":"")+"mine"+(on?"-lit":""));
            }
        }
        Start();
        Box(2,2,28,28,0x163233,164);
        for(int i=0;i<2;i++)for(int j=0;j<2;j++){
            int x=i==0?2:27,y=j==0?2:27;
            Box(i==0?2:20,y,10,3,K);Box(x,j==0?2:20,3,10,K);
            Box(i==0?3:20,y,9,2,Teal);Box(x,j==0?2:20,2,9,Teal);
        }
        foreach(int y in new[]{6,14})for(int i=0;i<7;i++){
            Box(15-i,y+i,2,4,Mint);Box(15+i,y+i,2,4,Mint);
            Box(15-i,y+i+2,2,2,Teal);Box(15+i,y+i+2,2,2,Teal);
        }
        Sprite("exit");
        foreach(string name in new[]{"bullet","enemy-bullet","shell"}){
            bool shell=name=="shell";int a=shell?12:8;
            Start(a,a);int[] p=shell?rust:name=="bullet"?gold:red;
            Box(1,1,a-2,a-2,K);Box(2,0,a-4,a,K);Box(2,2,a-4,a-4,p[3]);
            Box(3,1,a-6,a-4,p[4]);Box(3,2,2,shell?5:3,p[5]);
            if(shell) {Box(2,8,8,1,p[1]);Box(2,9,8,1,p[3]);}
            Sprite(name);
        }
    }

    // One seeded set of ejecta and overlapping lobes, sampled at six ages.
    static void Burst(int frame){
        Start(96,96);gen=new Random(3812);
        double speed=new double[]{.24,.61,.89,1,1.08,1.1}[frame];
        double[] px=new double[22],py=new double[22],rad=new double[22];
        for(int j=0;j<22;j++){
            double a=6.283*j/22,r=(j%3==0?7:17)+R(11);
            px[j]=48+Math.Cos(a)*r*speed;
            py[j]=48+Math.Sin(a)*r*speed-Math.Max(0,frame-2)*2;
            rad[j]=(10+R(8))*new double[]{.51,.94,1,1.02,.92,.78}[frame];
        }
        int[] fire={0x382f2b,0x6a4130,0xb34b23,0xe66a28,0xffa53a,0xffda68,0xfff9cd};
        int[] smoke={0x282729,0x403b39,0x564f48,0x6a6256,0x857966,0xa18e72};
        for(int y=1;y<95;y++)for(int x=1;x<95;x++){
            double dx=x-48,dy=y-48,d=Math.Sqrt(dx*dx+dy*dy);
            double noise=field[x%32,y%32]*.26+Math.Sin(x*1.3+y*.46)*.73;
            double f=0,cloud=-100;
            for(int j=0;j<22;j++){
                double sx=x-px[j],sy=y-py[j],q=Math.Sqrt(sx*sx+sy*sy);
                cloud=Math.Max(cloud,rad[j]-q+noise);
                f=Math.Max(f,rad[j]-q+(sx+sy)*.22);
            }
            double heat=(new double[]{18,32,31,20,7,-24}[frame]-d)*.65+f*.79+noise;
            if(cloud>0){
                int z=Math.Max(0,Math.Min(5,(int)((f+noise)/3)));
                int opacity=frame<4?255:frame==4?184:Math.Min(102,20+z*16);
                if(heat>2&&frame<5)P(x,y,fire[Math.Min(6,1+(int)((heat-2)/3.2))]);
                else P(x,y,smoke[z],opacity);
            }
        }
        for(int i=0;i<39;i++){
            double a=i*2.4,r=(29+R(14))*speed;
            int x=48+(int)(r*Math.Cos(a)),y=48+(int)(r*Math.Sin(a));
            int len=R(7)+2;
            if(frame>=4&&i%3!=0)continue;
            int c=i%3==0?0x3b3330:frame>2?Amber:0xffd66b;
            if(frame<3) Line(x,y,x-(int)(len*Math.Cos(a)),y-(int)(len*Math.Sin(a)),c);
            Box(x,y,2,2,c,frame==5?98:245);
        }
    }
    static void Effects(){
        Bitmap sheet=Start(576,96);
        for(int i=0;i<6;i++){
            Burst(i);if(i==2)Sprite("blast");
            Bitmap frame=b;b=sheet;Put(frame,96*i,0);
        }
        Sprite("blast-sheet");
    }
    static void Label(string str,int x,int y,int size,int colour,bool bold=false,bool center=false){
        using(Graphics g=Graphics.FromImage(b))
        using(Font font=new Font("Consolas",size,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel))
        using(Brush pen=new SolidBrush(C(colour))){
            g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
            if(center)x-=(int)g.MeasureString(str,font).Width/2;
            g.DrawString(str,font,pen,x,y);
        }
    }
    static void Sample(string name,int cx,int y,bool label=true){
        Bitmap img=sprites[name];Put(Scale(img,3),cx-img.Width*3/2,y+(32-img.Height)*3/2);
        if(label)Label(name,cx,y+102,15,0xd1d4ce,false,true);
    }
    static void Gallery(){
        const int paper=0x202527,ink=0xe6e4d6,dim=0xabb3b1,tray=0x373d40;
        Start(1872,1764);Box(0,0,b.Width,b.Height,paper);
        Box(72,49,10,51,Gold);Label("COLD FOUNDRY",102,39,58,ink,true);
        Label("TANCHIKI    /    FIELD ART    +    32 PX    /    3:1",1256,68,19,dim);
        Box(72,130,1728,2,Rail);
        Label("01    TERRAIN   /   TILE IDS",72,156,23,Gold,true);
        Label("02    VEHICLES",972,156,23,Gold,true);
        for(int i=0;i<8;i++)Label("+"+i,180+i*96,207,18,dim,false,true);
        for(int i=0;i<10;i++)Label((i*8).ToString("00"),72,276+i*96,20,ink,true);
        Box(132,240,768,960,tray);
        for(int i=0;i<80;i++)Put(Scale(tiles[i],3),132+96*(i%8),240+96*(i/8));
        Label("00-07   Yard      08-23   Steel      24-39   Brick",132,1218,19,ink);
        Label("40-43   Damage / brush      44-47   Unused",132,1250,19,dim);
        Label("48-63   Water     64-79   Ice        N1  E2  S4  W8",132,1282,19,ink);
        int row=0;
        foreach(string role in new[]{"player","ally","enemy","heavy"}){
            int y=240+row*138;
            Box(972,y,846,96,tray);
            int k=0;
            foreach(string part in new[]{"-hull","-hull-2","-turret"})Sample(role+part,1075+207*k++,y);
            for(int i=0;i<2;i++){
                int x=1650+96*i;
                Put(Scale(tiles[i*3],3),x-48,y);
                Sample(role+"-hull",x,y,false);
                Put(Scale(sprites[role+"-turret"],3),x-48,y,i);
            }
            row++;
        }
        string[] headings={"FRAME A","FRAME B","TURRET","ASSEMBLED"};
        for(int i=0;i<4;i++)Label(headings[i],1075+207*i,207,18,dim,false,true);
        Label("03    FIXTURES   /   EFFECTS",972,808,23,Gold,true);
        string[][] lines={
            new[]{"turret-base","enemy-gun","tank-shadow","barrel","exit"},
            new[]{"door-closed","door-open","switch-off","switch-on"},
            new[]{"mine","mine-lit","enemy-mine","enemy-mine-lit"}};
        for(int j=0;j<3;j++){
            int y=864+j*138;
            Box(972,y,j==0?846:546,96,tray);
            for(int i=0;i<lines[j].Length;i++)Sample(lines[j][i],1040+i*136,y);
        }
        string[] rounds={"bullet","enemy-bullet","shell"};
        for(int i=0;i<3;i++){
            int y=881+i*31;
            Sample(rounds[i],1668,y-48,false);
            Label(rounds[i],1690,y-10,15,ink);
        }
        Box(1530,1002,288,288,tray);Put(Scale(sprites["blast"],3),1530,1002);
        Label("blast",1674,1296,15,ink,false,true);
        Label("04    BLAST SEQUENCE    /    blast-sheet",72,1350,23,Gold,true);
        Box(72,1408,1728,288,tray);
        Put(Scale(sprites["blast-sheet"],3),72,1408);
        for(int i=0;i<6;i++)Label("0"+(i+1),216+288*i,1708,18,dim,false,true);
        Save(b,"sheet");
    }
    public static void Build(string dir){
        root=dir;Directory.CreateDirectory(Path.Combine(root,"sprites"));
        Atlas(); Vehicles(); Props(); Effects(); Gallery();
    }
    class ObjectArt{public string Kind;public int X,Y,Rot;}
    static List<ObjectArt> objects=new List<ObjectArt>();
    public static void Spawn(string type,int x,int y,string direction){
        objects.Add(new ObjectArt{Kind=type,X=x,Y=y,Rot=Array.IndexOf(new[]{"up","right","down","left"},direction)});
    }
    static bool IsWall(int id){return id==1||id==2||(id>=8&&id<=41);}
    static int[] Rejoin(int w,int h,int[] input){
        int[] output=(int[])input.Clone();
        int n=0;
        for(int i=0;i<input.Length;i++){
            int id=input[i]-1;if(!IsWall(id))continue;
            int mask=0;
            for(int k=0;k<4;k++){
                int x=i%w+new[]{0,1,0,-1}[k],y=i/w+new[]{-1,0,1,0}[k];
                bool solid=x<0||y<0||x>=w||y>=h||IsWall(input[y*w+x]-1);
                foreach(ObjectArt o in objects)if(o.Kind=="door"&&o.X==x*32&&o.Y==y*32)solid=true;
                if(solid)mask|=1<<k;
            }
            output[i]=(id==2||id>=8&&id<=23?8:24)+mask+1;
            if(output[i]!=input[i])n++;
        }
        Console.WriteLine("Map cells with stale wall masks: "+n);return output;
    }
    public static void Level(int w,int h,int[] ground,int[] walls){
        foreach(bool fix in new[]{false,true}){
            Start(32*w,32*h);
            foreach(int[] layer in new[]{ground,fix?Rejoin(w,h,walls):walls}){
                for(int i=0;i<layer.Length;i++)if(layer[i]!=0)Put(tiles[layer[i]-1],i%w*32,i/w*32);
            }
            foreach(ObjectArt o in objects){
                int x=o.X,y=o.Y;
                if(o.Kind=="player"||o.Kind=="patroller"){
                    string who=o.Kind=="player"?"player":"enemy";
                    Put(sprites["tank-shadow"],x,y);
                    Put(sprites[who+"-hull"],x,y,o.Rot);
                    Put(sprites[who+"-turret"],x,y,o.Rot);
                }else if(o.Kind=="turret"){
                    Put(sprites["turret-base"],x,y);Put(sprites["enemy-turret"],x,y,o.Rot);
                }else Put(sprites[o.Kind=="door"?"door-closed":o.Kind=="mine"?"enemy-mine":o.Kind=="switch"?"switch-off":o.Kind],x,y);
            }
            Save(b,fix?"level-01-joined":"level-01");
            if(!fix){
                using(Bitmap large=Scale(b,2)){
                    for(int y=0;y<large.Height;y++)for(int x=0;x<large.Width;x++)
                        if(large.GetPixel(x,y)!=b.GetPixel(x/2,y/2)) throw new Exception("Scale mismatch");
                    Save(large,"level-01@2x");
                }
            }
        }
        Console.WriteLine("Objects: "+objects.Count);
    }
    public static void Verify(string src){
        string[] names=Directory.GetFiles(src,"*.png");
        if(sprites.Count!=names.Length)throw new Exception("sprite count");
        foreach(string file in names){
            string key=Path.GetFileNameWithoutExtension(file);
            using(Bitmap old=new Bitmap(file)){
                Bitmap a=sprites[key];if(old.Size!=a.Size)throw new Exception(key+" dimensions");
                int clear=0,paint=0;
                for(int y=0;y<a.Height;y++)for(int x=0;x<a.Width;x++){
                    if(a.GetPixel(x,y).A==0)clear++;else paint++;
                }
                if(clear==0||paint==0)throw new Exception(key+" alpha");
            }
        }
        for(int id=0;id<80;id++){
            for(int y=0;y<32;y++)for(int x=0;x<32;x++)
                if(tiles[id].GetPixel(x,y).A!=(id>=44&&id<=47?0:255))throw new Exception("Tile "+id+" alpha");
        }
        // Probe the middle of each side, excluding perpendicular edge treatment.
        foreach(int first in new[]{8,24,48,64})for(int m=0;m<16;m++)for(int k=0;k<4;k++){
            bool joined=(m&(1<<k))!=0;
            Bitmap expected=tiles[first+(joined?15:0)];
            for(int q=6;q<26;q++)for(int d=0;d<4;d++){
                int x=k==1?31-d:k==3?d:q,y=k==0?d:k==2?31-d:q;
                if(tiles[first+m].GetPixel(x,y)!=expected.GetPixel(x,y))throw new Exception("Edge "+(first+m)+"/"+k);
                if(d==0&&tiles[first].GetPixel(x,y)==tiles[first+15].GetPixel(x,y))
                    throw new Exception("Missing edge contrast");
            }
        }
        foreach(string role in new[]{"player","ally","enemy","heavy"}){
            int changes=0;
            for(int y=0;y<32;y++)for(int x=0;x<32;x++){
                Color c=sprites[role+"-hull"].GetPixel(x,y),alt=sprites[role+"-hull-2"].GetPixel(x,y);
                if(c!=alt)changes++;
                if(c.A!=alt.A)throw new Exception("Unstable silhouette");
            }
            if(changes<12)throw new Exception("Static treads");
        }
        Console.WriteLine("Validated "+names.Length+" sprites, 80 tile slots, 256 terrain edges, four tread pairs and 2x scaling.");
    }
}
