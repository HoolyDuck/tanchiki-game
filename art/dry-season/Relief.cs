using System;
using System.Drawing;
using System.Drawing.Imaging;

// Orthographic relief renderer. All dimensions in output pixels, including height.
public static partial class DrySeason {
    const double PI=Math.PI, Tau=2*PI;
    static double Sat(double a) { return Math.Min(1,Math.Max(0,a)); }
    static double S(double a,double b,double v) { double t=Sat((v-a)/(b-a)); return t*t*(3-2*t); }
    static double Len(double x,double y) { return Math.Sqrt(x*x+y*y); }
    static double Sq(double x) {return x*x;}
    static double Min(double a,double b,double c,double d) {return Math.Min(Math.Min(a,b),Math.Min(c,d));}
    static double Mix(double a,double b,double t) {return a+t*(b-a);}
    static double Mod(double x,double n) {return x-n*Math.Floor(x/n);}
    static double Bell(double a) {return Math.Exp(-a*a);}
    static int Byte(double x) { return (int)Math.Max(0,Math.Min(255,x+.5)); }
    struct RGB {
        public double r,g,b;
        public RGB(double red,double green,double blue) { r=red; g=green; b=blue; }
        public static RGB operator +(RGB a,RGB b) {return new RGB(a.r+b.r,a.g+b.g,a.b+b.b);}
        public static RGB operator +(RGB a,double v) {return new RGB(a.r+v,a.g+v,a.b+v);}
        public static RGB operator *(RGB a,double v) {return new RGB(a.r*v,a.g*v,a.b*v);}
        public Color Out(double alpha) {return Color.FromArgb(Byte(alpha*255),Byte(r),Byte(g),Byte(b));}
    }
    static RGB C(int hex) {return new RGB(hex>>16,(hex>>8)&255,hex&255);}
    static RGB C(Color c) { return new RGB(c.R,c.G,c.B); }
    static RGB Lerp(RGB a,RGB b,double t) {return a*(1-t)+b*t;}
    static RGB Lerp(int a,int b,double t) {return Lerp(C(a),C(b),t);}
    static double Hash(int x,int y,int key) {
        unchecked {
            uint a=(uint)x*0x7f4a7c15u+(uint)y*0x94d049bbu+(uint)key*0x9e3779b9u;
            a=(a^(a>>16))*0x7feb352du; a=(a^(a>>15))*0x846ca68bu;
            return (a^(a>>16))*(2.0/4294967296.0)-1;
        }
    }
    // Smooth noise on a torus, or an unbounded plane when the periods are zero.
    static double N(double x,double y,int key,int px=0,int py=0) {
        int a=(int)Math.Floor(x),b=(int)Math.Floor(y);
        double u=S(0,1,x-a),v=S(0,1,y-b);
        if(px!=0) a=(a%px+px)%px;
        if(py!=0) b=(b%py+py)%py;
        int c=a+1==px && px!=0?0:a+1,d=b+1==py && py!=0?0:b+1;
        return Mix(Mix(Hash(a,b,key),Hash(c,b,key),u),Mix(Hash(a,d,key),Hash(c,d,key),u),v);
    }
    static double Noise(double x,double y,int k,double size) {return N(x/size,y/size,k);}
    static double Fbm(double x,double y,int k,double size) {
        return Noise(x,y,k,size)+.52*Noise(x,y,k+1,size*.48)+.28*Noise(x,y,k+2,size*.23)+.14*Noise(x,y,k+3,size*.12);
    }
    static Bitmap Canvas(int w=32,int h=32) {return new Bitmap(w,h,PixelFormat.Format32bppArgb);}
    static void Over(Bitmap b,Bitmap add,int x=0,int y=0) {
        using (Graphics g=Graphics.FromImage(b)) g.DrawImageUnscaled(add,x,y);
    }
    static Bitmap Copy(Bitmap b) {return b.Clone(new Rectangle(0,0,b.Width,b.Height),PixelFormat.Format32bppArgb);}
    delegate Color Ink(double x,double y);
    static Bitmap Raster(Ink fn,int w=32,int h=32) {
        Bitmap b=Canvas(w,h);
        for(int y=0;y<h;y++) for(int x=0;x<w;x++) b.SetPixel(x,y,fn(x+.5,y+.5));
        return b;
    }
    static void Glow(Bitmap b,double x,double y,int hue,double rad,double amt) {
        for(int j=0;j<b.Height;j++) for(int i=0;i<b.Width;i++) {
            double q=amt*Math.Exp(-(Sq(i+.5-x)+Sq(j+.5-y))/Sq(rad));
            if(q<.005)continue;
            Color p=b.GetPixel(i,j); double a=p.A/255.0;
            b.SetPixel(i,j,Lerp(C(p),C(hue),q/(a+q-a*q)).Out(a+q-a*q));
        }
    }

    const int AA=4, M=32*AA;
    const int OIL=0x1c1b19, IRON=0x484441, STEEL=0x85817a, ALLOY=0xbcb9ae,
        BRIGHT=0xe0ded2, RED=0xc82917, OCHRE=0xe7b320, ORANGE=0xf0781b, TEAL=0x23c6b3;
    struct Sample {
        public double z,metal,emit;
        public RGB c;
        public Sample(double h,RGB col,double spec,double light=0) { z=h;c=col;metal=spec;emit=light; }
    }
    delegate double Field(double x,double y);
    delegate Sample Material(double x,double y,Sample p);
    class Model {
        Sample[] grid=new Sample[M*M];
        int seed;
        public bool turn=false;
        public Model(int key=1) {seed=key;}
        public void Shape(double x0,double y0,double x1,double y1,Field dist,double height,int color,
                double bevel,double rise,double metal,Field crown=null,double emit=0) {
            for(int j=(int)Math.Max(0,Math.Floor(y0*AA));j<Math.Min(M,y1*AA);j++)
            for(int i=(int)Math.Max(0,Math.Floor(x0*AA));i<Math.Min(M,x1*AA);i++) {
                double x=(i+.5)/AA,y=(j+.5)/AA,d=dist(x,y);
                if(d<0)continue;
                double t=bevel>0?Sat(d/bevel):1;
                double z=height-(1-t)*rise+(crown==null?0:crown(x,y));
                int pos=turn?i*M+M-1-j:j*M+i;
                if(z>=grid[pos].z)grid[pos]=new Sample(z,C(color)*(.72+.28*S(0,.52,d)),metal,emit);
            }
        }
        // Cut corners leave planar facets. No radius applied to a rectangular face.
        public void Box(double l,double t,double r,double b,double z,int c,double cut=0,double bevel=.6,
                        double rise=.48,double metal=.45,Field crown=null,double emit=0) {
            Shape(l,t,r,b,(x,y)=>{
                double dx=Math.Min(x-l,r-x),dy=Math.Min(y-t,b-y);
                return cut>0?Math.Min(Math.Min(dx,dy),(dx+dy-cut)*.7071):Math.Min(dx,dy);
            },z,c,bevel,rise,metal,crown,emit);
        }
        public void Disk(double x,double y,double rx,double ry,double z,int c,double bevel=.65,
                         double rise=.48,double metal=.55,double curve=0,double emit=0) {
            Shape(x-rx,y-ry,x+rx,y+ry,(u,v)=> (1-Len((u-x)/rx,(v-y)/ry))*Math.Min(rx,ry),
                z,c,bevel,rise,metal,(u,v)=>curve*Math.Sqrt(Math.Max(0,1-Sq((u-x)/rx)-Sq((v-y)/ry))),emit);
        }
        // Clockwise vertices in screen coordinates, convex contours.
        public void Poly(double z,int c,double bevel,double rise,double metal,params double[] p) {
            double left=32,top=32,right=0,bottom=0;
            double[] norm=new double[p.Length];
            for(int a=0,b=p.Length-2;a<p.Length;b=a,a+=2) {
                left=Math.Min(left,p[a]);top=Math.Min(top,p[a+1]);
                right=Math.Max(right,p[a]);bottom=Math.Max(bottom,p[a+1]);
                norm[a]=1/Len(p[a]-p[b],p[a+1]-p[b+1]);
            }
            Shape(left,top,right,bottom,(x,y)=>{
                double d=50;
                for(int a=0,b=p.Length-2;a<p.Length;b=a,a+=2)
                    d=Math.Min(d,((p[a]-p[b])*(y-p[b+1])-(p[a+1]-p[b+1])*(x-p[b]))*norm[a]);
                return d;
            },z,c,bevel,rise,metal);
        }
        public void Beam(double x,double y,double x2,double y2,double w,double z,int c,double bevel=.5,double rise=.4) {
            double dx=x2-x,dy=y2-y,rat=.5*w/Len(dx,dy),u=dy*rat,v=-dx*rat;
            Poly(z,c,bevel,rise,.55,x+u,y+v,x2+u,y2+v,x2-u,y2-v,x-u,y-v);
        }
        public void Paint(Material fn) {
            for(int i=0;i<grid.Length;i++) grid[i]=fn((i%M+.5)/AA,(i/M+.5)/AA,grid[i]);
        }
        double Z(int i,int j) {return i<0||j<0||i>=M||j>=M?0:grid[j*M+i].z;}
        static readonly int[] dx={-1,0,1,1,1,0,-1,-1},dy={-1,-1,-1,0,1,1,1,0};
        RGB Light(int i,int j,Sample p) {
            double x=(i+.5)/AA,y=(j+.5)/AA,z=p.z;
            // Height derivatives across cut edges are bounded to preserve lit lips.
            double gx=(Math.Min(1.0,Math.Max(-1.0,Z(i+1,j)-z))-Math.Min(1.0,Math.Max(-1.0,Z(i-1,j)-z)))*AA*.5;
            double gy=(Math.Min(1.0,Math.Max(-1.0,Z(i,j+1)-z))-Math.Min(1.0,Math.Max(-1.0,Z(i,j-1)-z)))*AA*.5;
            double fleck=Noise(x,y,seed+296,.73),dust=Noise(x,y,seed+15,2.4);
            gx+=.055*fleck;gy+=.065*Noise(x,y,seed+197,.62);
            double iz=1/Math.Sqrt(1+gx*gx+gy*gy);
            double light=(gx*.49+gy*.61+.623)*iz;
            double spec=Math.Pow(Sat((gx*.272+gy*.339+.901)*iz),26);
            double occ=0,rim=0,cast=0;
            for(int d=0;d<8;d++) {
                double f=Z(i+dx[d]*2,j+dy[d]*2);
                occ+=Sat((f-z)*1.3)+.58*Sat((Z(i+dx[d]*6,j+dy[d]*6)-z)*.48);
                if(f==0)rim+=.125;
            }
            for(int t=-1;t<=1;t++) {
                double shade=0;
                for(int a=2;a<=32;a+=a<10?2:5) {
                    double diff=Z(i-(int)(a*(.63+t*.19)+.5),j-(int)(a*(.8-t*.14)+.5))-z;
                    shade=Math.Max(shade,S(.11,.35+a*.08,diff-.17*a));
                }
                cast+=shade/3;
            }
            double bounce=(1-.48*cast)*Math.Exp(-.115*occ)*(1-.98*rim);
            double texture=1+.088*fleck+.071*dust+.039*Noise(x,y,seed+82,5);
            RGB baseCol=p.c*((.30+1.08*Math.Max(0,light))*texture);
            double glint=p.metal*(145*spec+8*Sat(light))*(1+.35*fleck);
            RGB reflected=new RGB(1,.989,.94)*glint+new RGB(3,3,4)*(1-light);
            return Lerp((baseCol+reflected)*bounce,p.c,p.emit);
        }
        // Separate contact and penumbra; a translucent result can also be laid over a team disc.
        public Bitmap Finish(double shift=2,double softness=1.5,double dark=.8) {
            double[] a=new double[1024]; RGB[] col=new RGB[1024];
            for(int j=0;j<M;j++)for(int i=0;i<M;i++) {
                Sample p=grid[j*M+i]; if(p.z<=0)continue;
                int index=j/AA*32+i/AA;
                a[index]+=1.0/(AA*AA); col[index]+=Light(i,j,p)*(1.0/(AA*AA));
            }
            Bitmap b=Canvas();
            for(int y=0;y<32;y++)for(int x=0;x<32;x++) {
                int index=y*32+x;
                double alpha=a[index],shadow=0;
                if(alpha<1 && dark>0) {
                    double sum=0;
                    for(int v=-5;v<=5;v++)for(int u=-5;u<=5;u++) {
                        double w=Math.Exp(-.5*(Sq(u+shift*.78)+Sq(v+shift))/Sq(softness));
                        sum+=w;
                        if(x+u>=0&&x+u<32&&y+v>=0&&y+v<32) shadow+=a[index+u+v*32]*w;
                    }
                    shadow*=(1-alpha)*dark*S(.5,2.95,Edge(x+.5,y+.5))/sum;
                }
                RGB fg=col[index]*(1+.048*Hash(x,y,seed+999));
                double opacity=alpha+shadow;
                if(opacity>0)b.SetPixel(x,y,((fg+C(0x0d0b09)*shadow)*(1/opacity)).Out(opacity));
            }
            return b;
        }
    }
}
