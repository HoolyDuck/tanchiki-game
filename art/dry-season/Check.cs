using System;
using System.IO;
using System.Drawing;

public static partial class DrySeason {
    static void Require(bool ok,string why) {
        if(!ok)throw new InvalidDataException(why);
    }
    static void SizeOf(string key,int w,int h) {
        Require(files.ContainsKey(key),key+" is absent");
        Bitmap b=files[key];
        Require(b.Width==w&&b.Height==h,"Size of "+key);
    }
    static void Pair(int i,int j,bool down) {
        for(int p=0;p<32;p++) {
            Color a=down?atlas[i].GetPixel(p,31):atlas[i].GetPixel(31,p);
            Color b=down?atlas[j].GetPixel(p,0):atlas[j].GetPixel(0,p);
            Require(a.ToArgb()==b.ToArgb(),"Seam "+i+" / "+j+" at "+p+(down?" vertical":" horizontal"));
        }
    }
    static void CheckTerrain() {
        for(int id=0;id<96;id++) {
            bool free=id==46||id==47||id==94||id==95;
            for(int y=0;y<32;y++)for(int x=0;x<32;x++) {
                Color c=files["tiles"].GetPixel((id%8)*32+x,(id/8)*32+y);
                Require(c.A==(free?0:255),"Opacity of "+id);
                Require(c.ToArgb()==atlas[id].GetPixel(x,y).ToArgb(),"Slot "+id);
            }
        }
        foreach(int[] group in new[]{new[]{0,3,4,5,6,7,42,43,44,93},
                        new[]{80,81,82,83,88,90},new[]{84,85,86,87,89,91,92}}) {
            foreach(int i in group)foreach(int j in group) {Pair(i,j,true);Pair(i,j,false);}
        }
        foreach(int k in new[]{48,64})for(int a=0;a<16;a++)for(int b=0;b<16;b++) {
            if((a&2)!=0&&(b&8)!=0)Pair(k+a,k+b,false);
            if((a&4)!=0&&(b&1)!=0)Pair(k+a,k+b,true);
        }
    }
    static void CheckSprites() {
        string[] required={"turret-base","enemy-gun","tank-shadow","barrel","door-closed",
            "door-closed-v","door-open","switch-off","switch-on","exit","mine","mine-lit",
            "enemy-mine","enemy-mine-lit"};
        foreach(string name in required)SizeOf("sprites/"+name,32,32);
        foreach(string key in Names) {
            foreach(string suffix in new[]{"-hull","-hull-2","-turret"})SizeOf("sprites/"+key+suffix,32,32);
            Bitmap a=sprites[key+"-hull"],b=sprites[key+"-hull-2"];
            int diff=0;
            for(int y=0;y<32;y++)for(int x=0;x<32;x++)
                if(a.GetPixel(x,y).ToArgb()!=b.GetPixel(x,y).ToArgb())diff++;
            Require(diff>20,key+" missing motion");
            Require(sprites[key+"-turret"].GetPixel(16,16).A==255,"Turret pivot");
        }
        SizeOf("sprites/bullet",8,8);SizeOf("sprites/enemy-bullet",8,8);SizeOf("sprites/shell",12,12);
        SizeOf("sprites/blast",96,96);SizeOf("sprites/blast-sheet",576,96);
        Require(sprites.Count==31,"Sprite count");
        foreach(var pair in sprites) {
            Bitmap b=pair.Value;
            int lo=255,hi=0;
            for(int x=0;x<b.Width;x++)for(int y=0;y<b.Height;y++) {
                int a=b.GetPixel(x,y).A;lo=Math.Min(a,lo);hi=Math.Max(a,hi);
            }
            Require(lo==0&&hi>64,"Transparency of "+pair.Key);
        }
    }
    public static void Check() {
        SizeOf("tiles",256,384);
        CheckTerrain();CheckSprites();
        Require(objects.Count==9,"Unexpected number of objects");
        foreach(string kind in biomes) {
            string key="level-01-"+kind;
            SizeOf(key,640,480); SizeOf(key+"@2x",1280,960);
            Bitmap a=files[key],b=files[key+"@2x"];
            for(int y=0;y<b.Height;y++)for(int x=0;x<b.Width;x++) {
                Color c=b.GetPixel(x,y);
                Require(c.A==255&&c.ToArgb()==a.GetPixel(x/2,y/2).ToArgb(), "Map scaling error");
            }
        }
        Require(files.Count==40&&files.ContainsKey("sheet")&&files.ContainsKey("compare"),"File count");
        foreach(var pair in files) {
            using(Bitmap decoded=new Bitmap(Path.Combine(folder,pair.Key+".png"))) {
                Require(decoded.Size==pair.Value.Size,"PNG "+pair.Key);
            }
        }
        Console.WriteLine("Passed 40 PNG checks, alpha, atlas slots, terrain edges, tread motion, pivots and 2x scaling.");
    }
}
