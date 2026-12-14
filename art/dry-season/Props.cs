using System;
using System.Drawing;

public static partial class DrySeason {
    static Bitmap Drum() {
        Model m=new Model(104);
        m.Disk(15.3,18.55,9.87,9.58,1.35,OIL,1,.95,.46);
        m.Disk(15.3,17.41,9.65,9.5,2.1,STEEL,.84,.68,.59);
        m.Disk(15.3,16.18,9.34,9.52,2.98,0xb6420b,1,.84,.24);
        m.Disk(15.3,14,9.81,9.81,3.83,0x423930,.7,.58,.61);
        m.Disk(15.3,13.4,9.65,9.3,4.52,0xa29580,.93,.81,.56);
        m.Disk(15.3,13.4,8.48,8.23,4.94,OIL,.56,.45,.28);
        m.Disk(15.3,13.4,7.53,7.4,5.25,ORANGE,.71,.47,.23,.19,.08);
        m.Paint((x,y,p)=>{
            if(p.z>5.1&&Math.Abs(x+y-28.55)<2.78)p.c=C(0x30291f);
            return p;
        });
        m.Disk(11.9,10.05,1.77,1.77,5.91,0x53463a,.62,.48,.56);
        m.Disk(11.9,10.05,.82,.82,6.42,0xa59068,.42,.43,.69);
        return m.Finish(3.43,1.85,.85);
    }
    static Bitmap Gate(bool open,bool vertical) {
        Model m=new Model(385);
        m.turn=vertical;
        if(!open) {
            m.Box(.5,6,31.5,26,1.25,0x292823,.5,.75,.66,.28);
            for(int i=0;i<2;i++) {
                double x=i==0?3.5:16.5;
                m.Box(x,6,x+12,24.7,2.18,0x8c8778,.73,1.03,.82,.38);
                for(int j=0;j<3;j++) {
                    double y=7.1+j*5.45;
                    m.Box(x+.48,y,x+11.52,y+4.62,2.87,0x605e54,.27,.87,.61,.41);
                }
                m.Box(x+3.1,6.35,x+8.9,24.09,3.58,0x43423a,.6,.87,.67,.54);
                m.Box(x+4,10.5,x+8,20.8,4,0x1e2926,.48,.53,.42,.29);
                m.Box(x+4.78,11.67,x+7.22,19.5,4.23,TEAL,.32,.52,.33,.18,null,.61);
            }
        } else {
            for(int j=0;j<2;j++) {
                double y=j==0?7:22;
                m.Box(.5,y,31.5,y+2,1.08,0x454239,0,.51,.5,.47);
            }
        }
        for(int i=0;i<2;i++) {
            double u=i==0?.25:26.75;
            m.Box(u,4.32,u+5,26.67,4.12,0x33332d,.63,.79,.64,.27);
            for(int j=0;j<2;j++) {
                double y=j==0?5.3:19.1;
                m.Box(u+.37,y,u+4.63,y+6.46,4.94,0x979586,.33,.94,.87,.38);
            }
            if(open)m.Box(u+1,12.58,u+4,18.32,4.71,0x55ffdb,.13,.45,.34,.23,null,.81);
        }
        Bitmap b=m.Finish(1.7,1.06,.75);
        if(open) {Glow(b,2.85,15.5,TEAL,3.65,.32);Glow(b,29.15,15.5,TEAL,3.65,.32);}
        else if(vertical){Glow(b,16,9.5,TEAL,4,.26);Glow(b,16,22.5,TEAL,4,.26);}
        else {Glow(b,9.5,15.5,TEAL,4,.26);Glow(b,22.5,15.5,TEAL,4,.26);}
        return b;
    }
    static Bitmap Button(bool on) {
        Model m=new Model(179);
        m.Disk(16,16.68,11.3,10.82,1.93,0x39362b,1.3,1,.45);
        m.Disk(16,16.21,9.75,9.32,2.66,0x96917d,1.17,.77,.48);
        m.Disk(16,16.07,8.41,7.92,2.78,0x19231f,.64,.49,.33);
        m.Disk(16,on?16:14.11,7.28,6.77,3.48,on?TEAL:0x12675f,1.3,.85,.58,on?.2:1.75,on?.55:0);
        m.Disk(16,on?16:13.12,5.84,5.27,5.03,on?0x63ffe1:0x20887d,1.45,.78,.62,.82,on?.73:0);
        Bitmap b=m.Finish(1.36,1.45,.76);
        if(on) Glow(b,16,16,0x37facf,9.52,.46);
        return b;
    }
    static Bitmap ExitPad() {
        Model m=new Model(347);
        m.Box(1.68,1.68,30.32,30.32,1.5,0x34362f,3.68,1,.87,.52);
        m.Box(3,3,29,29,1.97,0x88867a,2.5,1.24,.78,.43);
        m.Box(4.5,4.5,27.5,27.5,2.41,0x223631,1.7,.74,.53,.45);
        for(int i=0;i<2;i++) {
            double y=7.2+i*8.15;
            m.Poly(3.12,TEAL,.42,.33,.21,8,y+5.4,16,y,16,y+4.49,8,y+9.89);
            m.Poly(3.12,TEAL,.42,.33,.21,16,y,24,y+5.4,24,y+9.89,16,y+4.49);
        }
        for(int i=0;i<4;i++) {
            double x=i%2==0?4.5:27.5,y=i<2?4.5:27.5;
            m.Disk(x,y,1.22,1.22,3.23,0x57f8cf,.48,.4,.31,0,.7);
        }
        Bitmap b=m.Finish(1.2,1.12,.63);
        Glow(b,16,16,0x2de9bf,9.36,.27);
        return b;
    }
    static Bitmap Mine(bool hostile,bool lit) {
        Model m=new Model(76);
        int color=hostile?RED:OCHRE;
        m.Disk(16,16.5,8,7.56,1.39,0x25231e,.96,.78,.34);
        for(int i=0;i<6;i++) {
            double u=Math.Cos(Tau*i/6),v=Math.Sin(Tau*i/6);
            m.Beam(16+6*u,16+6*v,16+8.8*u,16+8.8*v,2.71,2.19,0x756f5f);
        }
        m.Disk(16,15.76,6.85,6.56,2.77,color,.89,.73,.38,.32,.19);
        m.Disk(16,15.76,4.86,4.53,3.36,0x372e28,.86,.54,.56,.37);
        m.Disk(16,15.76,2.4,2.34,4.42,lit?0xffd979:0xb54b11,.6,.54,.45,.63,lit?.92:.17);
        Bitmap b=m.Finish(1.53,1.21,.85);
        if(lit){Glow(b,16,15.76,ORANGE,4.18,.54);Glow(b,16,15.76,0xffffb6,1.85,.97);}
        return b;
    }
    static Bitmap Projectile(int kind) {
        int n=kind==2?12:8;
        double h=n*.5;
        int hue=kind==0?0xffc64a:kind==1?0xff3215:ORANGE;
        return Raster((x,y)=>{
            double u=x-h,v=y-h;
            double dot=Len(u/(h*.39),v/(h*.73));
            double inner=Sat(1-dot*1.52);
            double alpha=Math.Max(S(1.1,.71,dot),.66*Bell(Len(u,v)/(.69*h)));
            RGB body=Lerp(C(hue),C(0xfffee4),S(.04,.44,inner));
            if(kind==2&&dot<.93&&v>2.2)body=C(0x914018);
            return body.Out(alpha*S(h*1.12,h*.79,Len(u,v)));
        },n,n);
    }
}
