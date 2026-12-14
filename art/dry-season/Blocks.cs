using System;
using System.Drawing;

public static partial class DrySeason {
    // All four sides of a wall remain present even at mask 15.
    static Bitmap Block(int type,int key,int damage=0) {
        Model b=new Model(key+351);
        b.Box(.45,.5,30.55,30.6,1.3,0x211c14,.55,.55,.6,.05);
        b.Box(1,1,30,29.3,2,0x403929,.4,.7,.5,.14);
        b.Box(1,1,29,28,2.7,type==1?0x4a3019:0x36352a,.55,.65,.56,.27);
        if(type==2) {
            b.Box(2,2,28,27,3,0x292a21,.55,.55,.28,.2);
            for(int j=0;j<2;j++) for(int i=0;i<2;i++) {
                double x=2.8+12.9*i,y=2.25+12.65*j;
                b.Box(x-.58,y-.52,x+12.14,y+11.85,3.55,0x67634f,.65,.56,.44,.28);
                b.Box(x,y,x+11.55,y+11.4,4.7,0xb6b6a0,.62,1.25,1.04,.22);
            }
            b.Paint((x,y,p)=>{
                if(p.z<=0)return p;
                double n=Fbm(x,y,key+67,4),grain=Noise(x,y,key+112,.72);
                if(p.z>3.56) {
                    double u=Math.Abs(x-(x<15?8.57:21.47)),v=Math.Abs(y-(y<14.4?7.95:20.6));
                    double box=Math.Max(u,v);
                    double inside=S(3.75,2.56,box+n*.15);
                    p.z-=inside*.70;
                    p.c=p.c*(1-.18*inside+.136*n+.083*grain);
                    if(n+grain*.69<-.99){p.z-=.36;p.c=p.c*.63;}
                    if(box>4.5&&grain+n>1.17){p.z-=.45;p.c=p.c*.82;}
                } else p.c=p.c*(1+.2*n);
                return p;
            });
        } else if(type==1) {
            for(int j=0;j<3;j++) {
                double y=2+j*8.46;
                b.Box(1.95,y,28.3,y+7.82,3.5,new[]{0x826035,0x927042,0x78572e}[j],0,.73,.60,.05);
            }
            for(int i=0;i<2;i++) {
                double x=3.45+i*19.5;
                b.Box(x-.48,1.5,x+3.68,27.7,3.68,0x392512,0,.4,.25,.16);
                b.Box(x,1.42,x+3.25,27.6,4.43,0x70502a,0,.56,.57,.10);
                for(int j=0;j<2;j++)b.Disk(x+1.5,4+j*20.8,.74,.74,4.72,0x59432b,.4,.28,.48);
            }
            b.Paint((x,y,p)=>{
                if(p.z<1)return p;
                bool slat=(x>3&&x<7.2||x>22.5&&x<26.7)&&y<28;
                double u=slat?y:x,v=slat?x:y;
                double w=v+.42*Noise(u,v,79+key,4)+.48*Bell((u-17)/3)*Bell((v-7)/2);
                double grain=N(u/5,w*1.52,key+9)+.5*N(u/2,w*2,key+31);
                double knot=Fbm(u*.48,v,key+5,3);
                p.c=p.c*(1+.18*grain+.15*knot+.09*Noise(x,y,key+97,.68));
                p.z+=.08*grain;
                if(knot+grain*.45< -1.05) {p.c=p.c*.60;p.z-=.21;}
                if(damage==0)return p;
                // Angular splinters cut down through lid, battens and frame.
                double wav=1.65*Noise(x,.7,7,2.25)+.71*Noise(x,.3,34,.91);
                double split=y-(7.1+.56*x+wav),fork=y-(26-x*.77+wav*1.2);
                double gap=Math.Abs(split)-.37-1.42*Bell((x-14)/6);
                if(x>9&&x<21)gap=Math.Min(gap,Math.Abs(fork)-.72);
                if(damage==2) {
                    double hole=Math.Max(Math.Abs(x-16+.32*(y-15))-8.4,
                                     Math.Abs(y-15-.23*(x-16))-6.9);
                    gap=Math.Min(gap-1.05,hole+N(x*.27,y*1.14,98)*4+wav*.6);
                    if(y>11&&y<17)gap=Math.Min(gap,Math.Abs(x-16+2*wav)-10);
                }
                if(gap<0) {
                    p.c=C(gap<-.86?0x19140e:0x442718)*(1+.22*knot);
                    p.z=gap<-.86?.6:1.55;
                } else if(gap<1.1) {p.c=Lerp(p.c,C(0xe4ac61),.65);p.z+=.33;}
                return p;
            });
        } else {
            b.Box(1.85,1.7,28.55,27.25,3.64,0x6a5842,.25,.98,.85);
            b.Box(3,2.8,27.35,26.15,3.93,0x24211c,0,.5,.3,.22);
            b.Paint((x,y,p)=>{
                if(p.z>3.7) {
                    double wear=Fbm(x,y,17,1.6);
                    if(Mod(x+y+.15*wear,7.86)<4.03) p.c=Lerp(ORANGE,0x453526,.18+.65*S(.55,1.1,wear));
                    p.c=p.c*(1+.1*wear);
                }
                return p;
            });
        }
        Bitmap back=Raster((x,y)=>(C(0x4c4431)*(1+.2*Noise(x,y,87,1.25))).Out(1));
        using(Bitmap tile=b.Finish(2.2,1.54,.95))Over(back,tile);
        return back;
    }
    static void Shrub(Bitmap ground,int v) {
        int seed=431+v*87; Random r=new Random(seed);
        Model m=new Model(seed);
        int[] leaves={0x1f3118,0x2d441f,0x314625,0x48592c,0x365332,0x526131,0x263e23};
        for(int k=0;k<=v;k++) {
            double cx=v==0?14.75:11+11*k,cy=v==0?14.65:12+8*k;
            double radius=v==0?10.3:8.8-k*2.35;
            m.Disk(cx,cy,radius*.95,radius*.92,1.6,0x1b2912,1,.6,0,3.4);
            for(int j=0;j<150;j++) {
                double a=r.NextDouble()*Tau,d=Math.Sqrt(r.NextDouble());
                double x=cx+Math.Cos(a)*radius*d,y=cy+Math.Sin(a)*radius*d;
                double h=2+5*Math.Sqrt(1-d*d)+1.4*r.NextDouble()-d;
                double s=.6+r.NextDouble()*1.38;
                m.Disk(x,y,s,s*.86,h,leaves[r.Next(leaves.Length)],.68,.37,.09,s*.6);
            }
        }
        using(Bitmap sprite=m.Finish(3.5,2,.86))Over(ground,sprite);
    }
    static void Cross(Bitmap ground) {
        Model m=new Model(64);
        m.Beam(12,26,17,5,4,1.21,0x25231f);
        m.Beam(5,22,25,7,4.2,2.4,0x282620);
        m.Beam(4.6,21,24.6,6,1.35,3.03,0x757570);
        m.Beam(4.5,23.5,26,7.3,1.3,2.9,0x373631);
        m.Beam(5,6,24,25,4.45,3.87,0x252522);
        m.Beam(3.8,7.3,22.95,26.45,1.1,4.15,0x565652);
        m.Beam(6,5,25,24,1.6,4.48,0x898881);
        m.Beam(14.7,15.1,19.5,3.2,4.67,5.08,0x242420);
        m.Beam(13,15.1,17.8,3.2,1.33,5.63,0x696963);
        m.Beam(17.2,3.4,21.5,5.1,1.6,6,0x9a968e);
        m.Disk(14,15,1.4,1.4,6.1,0x6c6661);
        using(Bitmap sprite=m.Finish(3.2,1.43,.78))Over(ground,sprite);
    }
}
