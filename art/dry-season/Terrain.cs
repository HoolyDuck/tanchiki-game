using System;
using System.Drawing;

public static partial class DrySeason {
    // All four variations share a periodic boundary, including the first derivative
    // of their blend weight. Endpoints of the 31-interval sample grid coincide.
    static double TileN(double x,double y,int k,int nx,int ny) {
        return N((x-.5)*nx/31.0,(y-.5)*ny/31.0,k,nx,ny);
    }
    static double Edge(double x,double y) { return Min(x,y,32-x,32-y); }
    static RGB Earth(int soil,int v,double x,double y) {
        double mask=S(.5,4.2,Edge(x,y));
        int k=soil*1000+15;
        Func<int,int,int,double> layer=(n,w,h)=>{
            double a=TileN(x,y,k+n,w,h);
            if(v==0)return a;
            // Blend with constant energy so no pale seams appear between cells.
            return (a*(1-mask)+TileN(x,y,k+v*73+n,w,h)*mask)/Math.Sqrt(Sq(mask)+Sq(1-mask));
        };
        double cloud=.54*layer(0,4,4)+.32*layer(15,8,7),tone=layer(1,8,9),motes=layer(2,17,18);
        double grain=layer(3,31,31),grit=layer(4,26,27);
        if(soil==0) {
            double sweep=layer(5,9,26),fines=layer(6,5,16);
            double shade=5*cloud+4*tone+6*motes+8*grain+7*grit+9*sweep+4*fines;
            RGB khaki=Lerp(0x9b8051,0xc1a675,.50+.085*tone+.12*cloud);
            // Sand drifts over the scoring in the paving. Leave most of the joint buried.
            double joint=Edge(x,y)-.5;
            double wear=Sat(.66+.38*layer(11,7,7)+.33*fines+.2*grain);
            shade+=wear*(-17*Bell(joint/.54)+
                       ((x<2||y<2)?21:6)*Bell((joint-1.05)/.48)*S(0,1,joint));
            shade-=34*S(1.48,1.94,grain+motes);
            if(v==1) shade+=mask*(3-28*S(1.32,1.87,sweep+grain));
            if(v==2) shade+=mask*(-3+7*fines);
            if(v==3) shade+=mask*(3+13*layer(8,3,11));
            return khaki+shade;
        }
        if(soil==1) {
            // Short diagonal blades with broader areas of dark thatch and sun-bleached tips.
            double blade=TileN(x+y,y,12+v,21,10);
            blade=Mix(TileN(x+y,y,12,21,10),blade,mask);
            double dry=Sat(.44+cloud*.22+tone*.22+.15*motes);
            RGB olive=Lerp(0x343b16,0x646026,dry);
            double straw=blade*.75+grain*.66+grit*.56+.36*motes;
            RGB turf=olive+(9*grain+8*grit+8*blade+6*motes);
            turf=turf+new RGB(31,30,22)*S(.68,1.51,straw);
            if(v==1)turf=turf+new RGB(-6,0,-1)*mask;
            if(v==2)turf=Lerp(turf,C(0x7d6c39)+(grain*17+grit*11+blade*9),
                            mask*.33*S(-.26,.91,layer(23,5,4)+.47*motes));
            if(v==3)turf=turf+(mask*(9*layer(9,4,13)-5));
            return turf;
        }
        double rock=5*cloud+4*tone+8*motes+11*grain+9*grit;
        RGB tar=Lerp(0x494945,0x625e50,Sat(.44+.11*tone+.15*cloud))+rock;
        tar=tar+new RGB(31,28,21)*S(1.31,1.88,grain+grit);
        if(v==1) {
            double branch=y-(25-.69*x+1.66*Noise(x,y,349,3.8)+.94*Noise(x,y,84,1.27));
            double fork=y-(7.8+.55*(x-9)+1.5*Noise(x,y,980,2));
            if(x>9&&x<20&&Math.Abs(fork)<Math.Abs(branch))branch=fork;
            tar=tar+mask*(14*Bell((branch-1.1)/.75)-34*Bell(branch/.7))*S(15,8,Math.Abs(x-16));
        } else if(v==2) {
            double d=Min(x-5,26-x,y-7,25-y)+grain*.7+tone+Noise(x,y,43,1.8);
            tar=Lerp(tar,C(0x4a4b46)+rock*.91,S(-1,.6,d)*mask)+(-10*mask*Bell(d/.84));
        } else if(v==3) {
            double d=Len((x-17)*.88,y-15)+Fbm(x,y,62,4)*2+grain;
            tar=Lerp(tar,tar*.74+new RGB(6,2,0),mask*(.31*S(12,6,d)+.5*S(7.5,5,d)));
        }
        return tar;
    }
    static Bitmap Floor(int soil,int v=0) {return Raster((x,y)=>Earth(soil,v,x,y).Out(1));}
    static Bitmap Lane(bool vertical) {
        return Raster((x,y)=>{
            double u=vertical?y:x,w=vertical?x:y;
            double n=TileN(u,w,247,22,18),shade=TileN(u,w,56,7,10);
            RGB tar=Earth(2,0,x,y);
            double edge=Math.Min(w,32-w);
            double dirt=S(5,.8,edge+shade*.9+.55*n)*S(.5,1.5,edge)*S(.5,2.5,Edge(x,y));
            tar=Lerp(tar,C(0x8c744e)+(n*32+shade*11),dirt*.68);
            double d=Math.Max(Math.Abs(w-16)-1.45,Math.Abs(Mod(u,16)-8)-5.35);
            return Lerp(tar,C(0xd0c8a9)+(n*24+shade*9),S(.64,-.42,d+.47*n)*(.9-.65*S(.7,1.6,n+shade))).Out(1);
        });
    }
    static Bitmap Worn() {
        return Raster((x,y)=>{
            double d=Len(x-16,1.17*(y-16))+Fbm(x,y,22,6)*3.25;
            double grit=Noise(x,y,94,.85)*24+Fbm(x,y,64,3)*16;
            return Lerp(Earth(0,0,x,y),C(0x806039)+grit,S(.5,5,Edge(x,y))*S(15,4,d)).Out(1);
        });
    }
    static double Pit(double x,double y) {
        double u=x-15,v=(y-16)*1.12;
        return Len(u,v)+1.92*Fbm(x,y,345,4)+.42*Noise(x,y,138,.84)
              +Math.Sin(Math.Atan2(v,u)*7)*.53;
    }
    static double PitZ(double r) {return Bell((r-8.3)/2.16)-1.95*S(8.35,2.4,r);}
    static Bitmap Crater(int soil) {
        return Raster((x,y)=>{
            RGB baseCol=Earth(soil,0,x,y);
            double r=Pit(x,y),amount=S(.5,4,Edge(x,y));
            double gx=PitZ(Pit(x+.85,y))-PitZ(Pit(x-.85,y)),gy=PitZ(Pit(x,y+.85))-PitZ(Pit(x,y-.85));
            double shine=Sat(.36+(.33*gx+.43*gy)/Math.Sqrt(1+gx*gx+gy*gy));
            double n=Noise(x,y,75,.78),q=Noise(x,y,535,2.5);
            RGB earth=C(soil==2?0x746352:0x9c7d54)+n*22+q*21;
            RGB ring=Lerp(earth,baseCol,.31)*(.49+1.05*shine);
            RGB hollow=Lerp(C(0x181411)+(q*8+n*6),ring,S(1.3,9,r+gx+gy+n*.75));
            double thrown=S(13.5,8.2,r+n);
            double grit=S(1.01,1.65,n+q)*S(15,10,r);
            return Lerp(baseCol,hollow,amount*Math.Max(thrown,grit)).Out(1);
        });
    }
    static Bitmap Stones(int soil) {
        Bitmap floor=Floor(soil);
        Model m=new Model(259);
        Random r=new Random(2127);
        int[] stone={0x8c7960,0xb69b77,0x65533b,0x776a51,0x988467};
        for(int j=0;j<23;j++) {
            double x=6+18*r.NextDouble(),y=19-.46*(x-14)+9*(r.NextDouble()-.5);
            double s=.6+r.NextDouble()*(j<5?2.45:.73);
            m.Poly(s,stone[r.Next(stone.Length)],s*.58,s*.53,.13,
                x-s,y-.5*s,x+.36*s,y-s,x+s,y,x+.72*s,y+.76*s,x-.69*s,y+.55*s);
        }
        using(Bitmap debris=m.Finish(1.62,1,.75))Over(floor,debris);
        return floor;
    }

    static RGB Liquid(double x,double y,bool frozen) {
        double n=TileN(x,y,42,4,4),m=TileN(x,y,77,13,17),dust=TileN(x,y,387,31,31);
        if(!frozen) {
            double w=TileN(x+.97*n,y+.38*n,280,6,18);
            double r=TileN(x,y+.4*n,380,3,14);
            double glitter=S(.85,1.47,w+r*.63);
            return Lerp(0x1d4041,0x487576,.46+.4*n+.16*m+.34*w)+
                   new RGB(61,70,62)*glitter+(dust*6+r*8);
        }
        // Warped periodic Voronoi fractures. Use cylindrical distance on each axis.
        double a=99,b=99,tint=0;
        for(int j=0;j<6;j++) {
            double dx=Mod(x+.33*m+15.5+Hash(j,8,2)*15.5,31)-15.5;
            double dy=Mod(y+.31*m+15.5+Hash(j,13,7)*15.5,31)-15.5;
            double d=Len(dx,dy);
            if(d<a){b=a;a=d;tint=Hash(j,9,78);}
            else if(d<b)b=d;
        }
        double scratch=TileN(x+y,y,290,18,4);
        RGB ice=Lerp(0x729299,0xbcd3d0,.57+.31*n+.16*m+.11*tint);
        double frost=TileN(x+2*y,y,447,9,3);
        return ice+(scratch*7+dust*6+(39+21*frost)*Bell((b-a)/.72)-14*Bell((b-a-1.6)/.98)
            +S(.55,1.45,frost+scratch*.4)*22);
    }
    static Bitmap Pool(int mask,bool frozen) {
        return Raster((x,y)=>{
            double n=TileN(x,y,90,9,9),g=TileN(x,y,819,28,30);
            double[] dist={y,32-x,32-y,x};
            double d=60,light=0;
            for(int j=0;j<4;j++) if((mask&(1<<j))==0) {
                double offset=dist[j]-3.2+n*1.28+g*.75;
                // Pinch the ends only at joined edges, so a change of side-bank
                // status across a join cannot cut the water or ice at the seam.
                int l=(j+3)%4,r=(j+1)%4;
                if((mask&(1<<l))!=0)offset+=10*Bell((dist[l]-.5)/.65);
                if((mask&(1<<r))!=0)offset+=10*Bell((dist[r]-.5)/.65);
                if(offset<d) {d=offset;light=(j==0||j==3)?-1:1;}
            }
            RGB water=Liquid(x,y,frozen);
            double sun=light*24*Bell((d+.46)/1.46);
            RGB bank=Lerp(Earth(0,0,x,y),C(0x75603c)+(n*19+g*26+sun),S(-4.2,-1,d));
            bank=bank+(-46*Bell((d+.3)/.65)+14*Bell((d+2)/.71));
            water=water+(light*17*Bell((d-.84)/2)+S(4,0,d)*(g*17+(frozen?36:4)));
            return Lerp(bank,water,S(-.36,.51,d)).Out(1);
        });
    }
}
