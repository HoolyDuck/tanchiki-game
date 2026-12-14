using System;
using System.IO;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;

public static partial class DrySeason {
    static string folder;
    static Bitmap[] atlas=new Bitmap[96];
    static Dictionary<string,Bitmap> sprites=new Dictionary<string,Bitmap>();
    static Dictionary<string,Bitmap> files=new Dictionary<string,Bitmap>();
    static string[] biomes={"sand","grass","asphalt"};
    static void Write(string name,Bitmap b) {
        b.Save(Path.Combine(folder,name+".png"),ImageFormat.Png);
        files[name]=b;
    }
    static void Tiles() {
        for(int i=0;i<96;i++)atlas[i]=Canvas();
        atlas[0]=Floor(0);
        atlas[1]=Block(1,8);
        atlas[2]=Block(2,8);
        for(int i=0;i<4;i++) {
            if(i!=0)atlas[2+i]=Floor(0,i);
            atlas[80+i]=Floor(1,i);atlas[84+i]=Floor(2,i);
        }
        atlas[6]=Stones(0);atlas[7]=Crater(0);
        for(int i=0;i<16;i++) {
            atlas[8+i]=Block(2,10+i);
            atlas[24+i]=Block(1,10+i);
            atlas[48+i]=Pool(i,false);atlas[64+i]=Pool(i,true);
        }
        atlas[40]=Block(1,8,1);atlas[41]=Block(1,8,2);
        atlas[42]=Floor(0);Shrub(atlas[42],0);
        atlas[43]=Floor(0);Shrub(atlas[43],1);
        atlas[44]=Floor(0);Cross(atlas[44]);
        atlas[45]=Block(3,5);
        atlas[88]=Crater(1);atlas[89]=Crater(2);atlas[90]=Stones(1);
        atlas[91]=Lane(false);atlas[92]=Lane(true);
        atlas[93]=Worn();
        Bitmap grid=Canvas(256,384);
        for(int i=0;i<96;i++)Over(grid,atlas[i],32*(i%8),32*(i/8));
        Write("tiles",grid);
    }
    static void Actors() {
        for(int i=0;i<4;i++) {
            sprites[Names[i]+"-hull"]=Body(i,0);
            sprites[Names[i]+"-hull-2"]=Body(i,1);
            sprites[Names[i]+"-turret"]=Top(i);
        }
        sprites["turret-base"]=Emplacement();
        sprites["enemy-gun"]=Top(4);
        sprites["tank-shadow"]=Contact();
        sprites["barrel"]=Drum();
        sprites["door-closed"]=Gate(false,false);
        sprites["door-closed-v"]=Gate(false,true);
        sprites["door-open"]=Gate(true,false);
        sprites["switch-off"]=Button(false);
        sprites["switch-on"]=Button(true);
        sprites["exit"]=ExitPad();
        for(int i=0;i<4;i++)sprites[(i>1?"enemy-":"")+"mine"+(i%2==1?"-lit":"")]=Mine(i>1,i%2==1);
        sprites["bullet"]=Projectile(0);
        sprites["enemy-bullet"]=Projectile(1);
        sprites["shell"]=Projectile(2);
        Bitmap strip=Canvas(576,96);
        for(int i=0;i<6;i++)using(Bitmap frame=Burst(i))Over(strip,frame,96*i);
        sprites["blast-sheet"]=strip;
        sprites["blast"]=strip.Clone(new Rectangle(192,0,96,96),PixelFormat.Format32bppArgb);
        foreach(var pair in sprites) Write("sprites/"+pair.Key,pair.Value);
    }
    public static void Build(string dir) {
        folder=dir;
        Directory.CreateDirectory(Path.Combine(folder,"sprites"));
        Tiles();Actors();
        Console.WriteLine("Baked 96 cells and {0} sprite files.",sprites.Count);
    }
    // Pixel replication, independent of host scaling and DPI.
    static Bitmap Scale(Bitmap b,int n) {
        if(n==1)return Copy(b);
        Bitmap result=Canvas(b.Width*n,b.Height*n);
        using(Graphics g=Graphics.FromImage(result)) {
            g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.NearestNeighbor;
            g.PixelOffsetMode=System.Drawing.Drawing2D.PixelOffsetMode.Half;
            g.CompositingMode=System.Drawing.Drawing2D.CompositingMode.SourceCopy;
            g.DrawImage(b,new Rectangle(0,0,result.Width,result.Height),0,0,b.Width,b.Height,GraphicsUnit.Pixel);
        }
        return result;
    }
    static Bitmap Actor(string name,int dir=0,int aim=-1) {
        if(aim<0)aim=dir;
        string lower=name=="turret"?"turret-base":name+"-hull";
        string upper=name=="turret"?"enemy-turret":name+"-turret";
        Bitmap b=Copy(sprites[lower]);
        b.RotateFlip((RotateFlipType)dir);
        using(Bitmap t=Copy(sprites[upper])) {
            t.RotateFlip((RotateFlipType)aim); Over(b,t);
        }
        return b;
    }
    struct Obj { public int x,y; public Bitmap art; }
    static List<Obj> objects=new List<Obj>();
    public static void Place(string type,int x,int y,string direction,bool vertical) {
        int dir=Array.IndexOf(new[]{"up","right","down","left"},direction);
        Bitmap sprite;
        switch(type) {
            case "player": case "turret":sprite=Actor(type,dir);break;
            case "patroller":sprite=Actor("enemy",dir);break;
            case "mine":sprite=sprites["enemy-mine"];break;
            case "door":sprite=sprites[vertical?"door-closed-v":"door-closed"];break;
            case "switch":sprite=sprites["switch-off"];break;
            default:sprite=sprites[type];break;
        }
        objects.Add(new Obj{x=x,y=y,art=sprite});
    }
    static Bitmap Terrain(int id,int biome) {
        if(biome==0)return atlas[id];
        int start=biome==1?80:84;
        switch(id) {
            case 0:return atlas[start];
            case 3:case 4:case 5:return atlas[start+id-2];
            case 6:return biome==1?atlas[90]:Stones(2);
            case 7:return atlas[87+biome];
            default:return atlas[id];
        }
    }
    public static void Maps(int width,int height,int first,int[] ground,int[] walls) {
        foreach(Obj obj in objects)
            if(obj.x%32!=0||obj.y%32!=0||walls[obj.y/32*width+obj.x/32]!=0)
                throw new Exception("Object off grid or inside wall.");
        for(int k=0;k<3;k++) {
            Bitmap b=Canvas(32*width,32*height);
            using(Graphics g=Graphics.FromImage(b)) {
                for(int i=0;i<width*height;i++) {
                    Bitmap tile=walls[i]!=0?atlas[walls[i]-first]:Terrain(ground[i]-first,k);
                    g.DrawImageUnscaled(tile,i%width*32,i/width*32);
                }
                foreach(Obj obj in objects)g.DrawImageUnscaled(obj.art,obj.x,obj.y);
            }
            string name="level-01-"+biomes[k];
            Write(name,b);Write(name+"@2x",Scale(b,2));
        }
        Console.WriteLine("Composited {0} objects in each of three maps.",objects.Count);
    }
}
