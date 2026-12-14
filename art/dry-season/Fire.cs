using System;
using System.Drawing;

public static partial class DrySeason {
    // Boluses retain their angle, size ranking and noise phase as the plume rises.
    // Accumulate back to front in premultiplied colour.
    static RGB Incandescent(double t) {
        if(t<.21)return Lerp(0x261e1b,0x79320f,S(0,.21,t));
        if(t<.47)return Lerp(0x79320f,0xe56410,S(.21,.47,t));
        if(t<.73)return Lerp(0xe56410,0xffbc38,S(.47,.73,t));
        return Lerp(0xffbc38,0xfffbd7,S(.73,1,t));
    }
    static Bitmap Burst(int frame) {
        double[] radii={12,23,32.5,35,38,40};
        double[] heat={1.16,1.04,.87,.61,.35,.03};
        double[] opacity={.88,.97,1,.97,.76,.36};
        double scale=radii[frame],hot=heat[frame],rise=frame*frame*.25;
        int count=22;
        double[] cx=new double[count],cy=new double[count],size=new double[count],variation=new double[count];
        for(int i=0;i<count;i++) {
            double angle=2.39*i+.18*Hash(i,4,19);
            double distance=.73*(1-i/(double)count)+Hash(i,49,12)*.12;
            cx[i]=scale*distance*Math.Cos(angle);
            cy[i]=scale*distance*Math.Sin(angle)-rise*(.58+.49*Hash(i,2,9));
            size[i]=scale*(.29+.12*Hash(i,73,3)+.052*Math.Sin(i+frame*.63));
            variation[i]=Hash(i,8,7);
        }
        Bitmap b=Raster((x,y)=>{
            double u=x-48,v=y-48,d=Len(u,v);
            double clip=S(47.6,40,d);
            if(clip<=0)return Color.Transparent;
            double fog=Fbm(u,v+rise,4148,9.3);
            // Expanding front of lit dust and warm incident light.
            double shell=Bell((d+2.6*fog-scale*1.14)/2.05);
            double a=clip*Sat(.68*hot*Bell(d/(scale*1.12))+.081*hot*shell);
            RGB rgb=Lerp(0xe55c0c,0xffc662,shell)*a;
            double px=u+Fbm(u,v+rise,39,7.8)*scale*.117;
            double py=v+Fbm(u,v+rise,138,7.1)*scale*.115;
            for(int i=0;i<count;i++) {
                double dx=(px-cx[i])/size[i],dy=(py-cy[i])/size[i],r=Len(dx,dy);
                if(r>1.55)continue;
                double n=Fbm(dx,dy-frame*.11,i*39+35,.61);
                double lobe=r+.21*n+.11*fog;
                double coverage=S(1.19,.66,lobe)*opacity[frame]*clip;
                if(coverage<=0)continue;
                double light=Sat(.52-.33*dx-.41*dy-.28*n+.11*fog);
                double depth=Sat(1-lobe);
                double temp=hot*(.46+.47*depth+.22*variation[i]+.37*i/count)
                         -.13*fog+.14*n-.037*frame;
                double soot=S(.53,.05,temp);
                RGB smoke=Lerp(0x211c1a,frame>3?0x9d9585:0x665342,light)*(.65+.31*depth);
                RGB c=Lerp(Incandescent(temp),smoke,soot);
                rgb=rgb*(1-coverage)+c*coverage;
                a=a*(1-coverage)+coverage;
            }
            if(frame<5) {
                for(int i=0;i<42;i++) {
                    double angle=Hash(i,14,9)*PI;
                    double dx=Math.Cos(angle),dy=Math.Sin(angle);
                    double dist=(.5+.45*Hash(i,23,37))*(24+frame*10.4);
                    double perp=u*dy-v*dx,along=u*dx+v*dy-dist;
                    if(Math.Abs(perp)>2||Math.Abs(along)>9)continue;
                    double spark=clip*Bell(perp/.69)*Bell(along/(1.45+Hash(i,79,43)*.94))*Sat(hot*1.6);
                    rgb=rgb*(1-spark)+C(0xffcc53)*spark;
                    a=a*(1-spark)+spark;
                }
            }
            if(a<.002)return Color.Transparent;
            return (rgb*(1/a)).Out(a);
        },96,96);
        return b;
    }
}
