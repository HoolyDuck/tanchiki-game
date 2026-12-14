using System;
using System.Drawing;

public static partial class DrySeason {
    static readonly string[] Names={"player","ally","enemy","heavy"};
    static Bitmap Roundel(bool hostile) {
        return Raster((x,y)=>{
            double d=Len(x-16,y-16);
            double rim=S(11.25,12.95,d),fade=S(16.4,15.28,d);
            RGB hue=Lerp(hostile?0x9c180b:0xae7811,hostile?0xe3361c:0xedc524,.42+.45*rim);
            double alpha=(.23+.46*rim)*fade;
            return (hue*(1+.06*Noise(x,y,612,1.05))).Out(alpha);
        });
    }
    static Bitmap Contact() {
        return Raster((x,y)=>{
            double u=Math.Abs(x-17.45),v=Math.Abs(y-18.1);
            double d=Math.Max(Math.Max(u-11.4,v-11.0),(u+v-20.2)*.707);
            return C(0x0e0a07).Out(S(3.1,-2.4,d)*.78);
        });
    }
    // Two tread phases. Only the exposed links change position.
    static Bitmap Body(int kind,int phase) {
        Model m=new Model(290+kind);
        bool friend=kind<2,scout=kind==1,heavy=kind==3,enemy=kind==2;
        int paint=friend?OCHRE:RED;
        double half=scout?9.5:heavy?12.5:10.94,len=scout?10.3:heavy?12.1:11.18;
        double tread=heavy?5.7:scout?3.7:4.7;
        double l=16-half,r=16+half,t=16-len,b=16+len;
        m.Box(l+1.5,t+1.5,r-1.5,b-.5,1.18,0x231e1a,1.2,.6,.54,.12);
        for(int side=0;side<2;side++) {
            double u=side==0?l:r-tread;
            m.Box(u,t,u+tread,b,1.73,0x161516,.95,.76,.61,.09);
            m.Box(u+.7,t+.5,u+tread-.7,b-.5,1.84,0x322d29,.3,.45,.37,.11);
            for(double y=t+.47+phase*1.32;y<b-.71;y+=2.64) {
                int col=y<t+3.1||y>b-3?0x494543:0x65625b;
                m.Box(u+.09,y,u+tread-.09,y+1.42,2.14,col,.22,.46,.39,.39);
            }
            // Partial fenders leave the ends of the tracks exposed.
            double start=scout?t+6:enemy?t+2.6:t+3.45;
            double end=heavy?b-4.2:enemy?b-6.5:b-5;
            double edge=side==0?u+.64:u-.52;
            m.Box(edge,start,edge+tread-.18,end,2.8,0x464545,.52,.73,.6,.31);
            m.Box(edge+.25,start+.4,edge+tread-.4,end-.6,3.55,
                heavy?0x777375:scout?0x9e9c92:0xb1aba3,.46,.94,.71,.64,
                (x,y)=>.29*Math.Sin((y-start)*.55));
            double mark=friend?end-2.8:start+1.4;
            m.Box(edge+.16,mark,edge+tread-.26,mark+2.35,3.98,paint,.18,.45,.29,.26,null,.17);
        }
        double x0=l+tread-1.25,x1=r-tread+1.25;
        m.Box(x0,t+.65,x1,b-.45,2.62,0x4c4946,scout?3:1.55,1,.82,.22);
        m.Box(x0+.54,t+1.22,x1-.54,b-1.33,3.78,heavy?0x767373:0x8e8b87,
            scout?3.2:1,1.48,.88,.53);
        m.Box(x0+1.45,b-5.58,x1-1.45,b-1.1,4.14,OIL,.3,.47,.3,.09);
        for(int i=0;i<3;i++)
            m.Box(x0+2.05,b-5+i*1.26,x1-2.05,b-4.4+i*1.26,4.44,0x625e57,0,.27,.25,.35);
        if(friend) {
            // Bright glacis with a raked cut at either shoulder.
            m.Poly(4.23,scout?0x868986:0xd3cfc5,1.45,.78,.61,
                x0+3.3,t+.85,x1-3.3,t+.85,x1-.7,t+5.25,x1-.7,17,x0+.7,17,x0+.7,t+5.25);
            if(!scout) m.Box(12,t+1.15,20,t+3.1,4.45,0xc39a29,.32,.49,.34,.19);
        } else {
            m.Box(x0+.59,t+1.46,x1-.59,t+7.86,4.37,heavy?0x9b9792:0xbeb9b3,.25,.98,.62,.56);
            m.Box(x0+1,t+1.03,x1-1,t+3.12,4.86,0xb11c13,.24,.55,.45,.25,null,.16);
        }
        m.Disk(16,16,scout?5.4:7.6,scout?5.4:7.6,4.66,0x302d28,.8,.49,.52);
        m.Disk(16,16,scout?4.7:6.64,scout?4.7:6.64,5.08,0x656361,.57,.45,.49);
        Bitmap hull=Roundel(!friend);
        using(Bitmap armor=m.Finish(1.74,1.31,.84))Over(hull,armor);
        return hull;
    }

    static void Tube(Model m,double x,double start,double width,double z) {
        double h=width*.5;
        m.Box(x-h,start,x+h,14,z,0x232323,.22,.39,.33,.31);
        m.Box(x-h+.5,start+.4,x+h-.67,13,z+.54,0x92908f,.08,.56,.45,.78,
              (u,v)=>.61*(1-Sq((u-x)/h)));
        m.Box(x-h-.28,start,x+h+.28,start+2.33,z+1.23,0x484749,.27,.63,.54,.63);
        m.Box(x-h+.45,start+.14,x+h-.4,start+1.03,z+1.39,0x1d1b19,0,.26,.23,.22);
        m.Box(x-h-.58,8,x+h+.58,12.85,z+1.46,0x747370,.43,.89,.54,.71);
    }
    static Bitmap Top(int kind) {
        Model m=new Model(721+kind);
        double radius=new[]{7.32,5.6,7.23,8.48,7.66}[kind];
        m.Disk(16,16.3,radius,radius,1.2,0x272426,.74,.53,.42);
        if(kind==3) {
            Tube(m,13.24,1.35,3.11,1.34);Tube(m,18.76,1.35,3.11,1.34);
        } else Tube(m,16,kind==1?2.45:.37,kind==1?2.86:kind==4?5.6:4,1.34);
        if(kind==0) {
            // High central ridge on a swept six-sided casting.
            m.Poly(3.84,0x918e8c,1.64,1.31,.61,
                12.84,9.23,19.16,9.23,23.44,17.92,20.2,22.26,11.8,22.26,8.56,17.92);
            m.Poly(4.77,0xb7b5b3,1.95,.94,.66,
                13.86,10.17,18.14,10.17,21.64,17.86,19.07,20.64,12.93,20.64,10.36,17.86);
            m.Box(12.94,19.62,19.06,22.36,5.1,OCHRE,.48,.67,.45,.34,null,.12);
            m.Disk(15,15.96,2.96,2.96,5.05,0x605950,.58,.4,.59);
            m.Disk(15,15.96,2.28,2.28,5.64,0x948677,.71,.45,.61,.44);
        } else if(kind==1) {
            m.Disk(16,16,5.36,6.41,3.01,0x94948c,1.32,.93,.58,2.53);
            m.Box(15.1,11,16.9,21.53,5.75,0xc99a2a,.16,.41,.42,.36,null,.17);
            m.Disk(14.98,16.83,2.31,2.44,5.94,0x555551,.69,.38,.55,.38);
        } else if(kind==2) {
            m.Box(8.76,10.87,23.24,22.23,3.42,0x767479,1.16,1.39,1.09,.57);
            m.Box(9.43,11.77,22.57,20.88,4.33,0xc7c3c0,.76,1.78,1.07,.75);
            m.Box(10.21,18.73,21.79,21.27,4.95,RED,.1,.56,.44,.28,null,.14);
            m.Box(14.48,11.2,20.41,17.86,4.86,0x696460,1.37,1.02,.52,.43);
            m.Box(15.06,12.31,19.83,16.61,5.46,0xa19c95,.88,.82,.63,.59);
        } else if(kind==3) {
            m.Box(7.5,8.62,24.5,23.92,3.87,0x88868b,3.05,1.6,1.14,.55);
            m.Box(8.95,10,23.05,22.62,4.72,0xaaa9a5,2.88,1.7,1.18,.71);
            m.Box(10.3,12.17,13.25,21.21,5.09,0xb82314,.3,.56,.41,.18,null,.18);
            m.Box(18.75,12.17,21.7,21.21,5.09,0xb82314,.3,.56,.41,.18,null,.18);
            m.Disk(16,16.8,3.83,4.2,5.56,0x444342,.91,.72,.69);
            m.Disk(16,16.8,2.8,3.1,6.19,0x898680,.82,.64,.65,.68);
        } else {
            m.Disk(16,16,7.32,7.32,3.93,0x85807a,1.38,1.15,.62,1.4);
            m.Box(11.25,10,20.75,22.5,5.92,0xb7b5b4,1,1.74,1.08,.67);
            m.Box(11.45,17.3,20.55,20.6,6.33,RED,.34,.63,.56,.24,null,.14);
        }
        return m.Finish(1.56,1.18,.83);
    }
    static Bitmap Emplacement() {
        Model m=new Model(82);
        m.Box(4,4,28,28,1.75,0x484540,3,1,.74,.43);
        for(int i=0;i<4;i++) {
            double x=i%2==0?7:25,y=i<2?7:25;
            m.Disk(x,y,2,2,2.2,0x8f8e84,.63,.44,.66);
            m.Disk(x,y,.88,.88,2.52,0x2c2928,.41,.28,.35);
        }
        m.Disk(16,16,11,11,2.86,0x252326,1.24,.86,.54);
        m.Disk(16,16,10.4,10.4,3.6,0xb32c1c,1,.71,.38,0,.13);
        m.Disk(16,16,8.62,8.62,4.34,0x56514c,.92,.78,.52);
        Bitmap res=Roundel(true);
        using(Bitmap mount=m.Finish(1.78,1.31,.78)) Over(res,mount);
        return res;
    }
}
