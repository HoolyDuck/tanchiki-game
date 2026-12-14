using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;

public static partial class DrySeason {
    // Composites for inspection only. The reference loader is isolated in Compare.
    const int BG=0x141815,INK=0xeeeade,LABEL=0xb1b5a7,GOLD=0xe6b94a,RULE=0x40473f;
    static Color InkColor(int hex) {return Color.FromArgb(255,Color.FromArgb(hex));}
    sealed class Board:IDisposable {
        public Bitmap page;
        public Graphics g;
        public Board(int width,int height) {
            page=Canvas(width,height); g=Graphics.FromImage(page);
            g.Clear(InkColor(BG));
            g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
        }
        public void Dispose() {g.Dispose();}
        public void Bar(int x,int y,int w,int h,int color) {
            using(Brush pen=new SolidBrush(InkColor(color)))g.FillRectangle(pen,x,y,w,h);
        }
        public void Text(string s,int x,int y,int px,int color=LABEL,bool strong=false,int align=0) {
            using(Font font=new Font(strong?"Arial":"Consolas",px,strong?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel))
            using(StringFormat format=new StringFormat(StringFormat.GenericTypographic))
            using(Brush pen=new SolidBrush(InkColor(color))) {
                format.Alignment=align<0?StringAlignment.Far:align>0?StringAlignment.Center:StringAlignment.Near;
                g.DrawString(s,font,pen,x,y,format);
            }
        }
        public void Mark(int x,int y,string num,string title) {
            Text(num,x,y+3,22,GOLD);
            Text(title,x+48,y,26,INK,true);
        }
        public void Checkers(int x,int y,int w=96,int h=96) {
            Bar(x,y,w,h,0x353934);
            using(Brush fill=new SolidBrush(InkColor(0x30342f)))
            for(int j=0;j<h/12;j++)for(int i=j%2;i<w/12;i+=2)
                g.FillRectangle(fill,x+i*12,y+j*12,12,12);
        }
        public void Stamp(Bitmap b,int x,int y,int factor=3) {
            using(Bitmap scaled=Scale(b,factor))g.DrawImageUnscaled(scaled,x,y);
        }
        public void Slot(Bitmap b,int x,int y,Bitmap floor=null) {
            if(floor==null)Checkers(x,y);else Stamp(floor,x,y);
            Stamp(b,x+(32-b.Width)*3/2,y+(32-b.Height)*3/2);
        }
    }
    static string TileLabel(int id) {
        if(id>=8&&id<=23)return "Steel";
        if(id>=24&&id<=39)return "Crate";
        if(id>=48&&id<=63)return "Water";
        if(id>=64&&id<=79)return "Ice";
        if(id<8)return new[]{"Sand","Crate","Steel","Sand B","Sand C","Sand D","Rubble","Crater"}[id];
        if(id<48)return new[]{"Split","Broken","Bush","Pair","Cross","Hazard","Free","Free"}[id-40];
        return new[]{"Grass","Grass B","Grass C","Grass D","Asphalt","Cracks","Patch","Stain",
            "Crater","Crater","Rubble","Road H","Road V","Dirt","Free","Free"}[id-80];
    }
    static void Sheet() {
        using(Board s=new Board(1824,2112)) {
            s.Bar(48,43,9,65,GOLD);
            s.Text("DRY SEASON",79,28,62,INK,true);
            s.Text("TANCHIKI    /    ART SET 02    /    32 PX AT 3X",83,99,16);
            int[] chips={OCHRE,RED,ORANGE,TEAL};
            string[] meanings={"Friendly","Hostile","Explosive","Interact"};
            for(int i=0;i<4;i++) {
                int x=980+i*205;
                s.Bar(x,49,183,6,chips[i]);s.Text(meanings[i],x,72,21,INK,true);
            }
            s.Bar(48,144,1728,1,RULE);
            s.Mark(48,166,"01","Terrain and blocks");
            s.Text("MASK    N 1    E 2    S 4    W 8",872,173,16,LABEL,false,-1);
            for(int i=0;i<96;i++) {
                int x=48+104*(i%8),y=232+124*(i/8);
                bool free=TileLabel(i)=="Free";
                if(free)s.Checkers(x,y);else s.Stamp(atlas[i],x,y);
                s.Text(i.ToString("D2"),x,y+99,15,free?LABEL:GOLD);
                s.Text(TileLabel(i),x+27,y+99,15,free?0x858c80:INK);
            }
            s.Bar(898,169,1,1538,RULE);
            s.Mark(926,166,"02","Vehicles");
            s.Text("HULL + TURRET   /   16,16 PIVOT",1776,173,16,LABEL,false,-1);
            string[] headings={"HULL","HULL 2","TURRET","ASSEMBLED","TURNED"};
            for(int i=0;i<5;i++)s.Text(headings[i],1120+146*i,217,16,LABEL,false,1);
            for(int i=0;i<4;i++) {
                int y=246+112*i;
                string name=Names[i];
                s.Bar(926,y+30,4,36,i<2?OCHRE:RED);
                s.Text(char.ToUpperInvariant(name[0])+name.Substring(1),944,y+34,22,INK,true);
                s.Slot(sprites[name+"-hull"],1072,y);
                s.Slot(sprites[name+"-hull-2"],1218,y);
                s.Slot(sprites[name+"-turret"],1364,y);
                using(Bitmap a=Actor(name))s.Slot(a,1510,y,atlas[80+i]);
                using(Bitmap a=Actor(name,1,0))s.Slot(a,1656,y,atlas[i==0?0:2+i]);
            }
            s.Bar(926,704,850,1,RULE);
            s.Mark(926,724,"03","Objects and states");
            string[] props={"turret-base","enemy-gun","tank-shadow","barrel","exit","door-closed",
                "door-closed-v","door-open","switch-off","switch-on","mine","mine-lit","enemy-mine",
                "enemy-mine-lit","Mounted"};
            for(int i=0;i<15;i++) {
                int x=962+170*(i%5),y=787+144*(i/5);
                if(i==14) {
                    using(Bitmap mounted=Copy(sprites["turret-base"])) {
                        Over(mounted,sprites["enemy-gun"]);s.Slot(mounted,x,y,atlas[84]);
                    }
                } else s.Slot(sprites[props[i]],x,y);
                s.Text(props[i],x+48,y+105,16,i==14?GOLD:INK,false,1);
            }
            s.Bar(926,1231,850,1,RULE);
            s.Mark(926,1252,"04","Projectiles and blast");
            s.Checkers(926,1314,288,288);s.Stamp(sprites["blast"],926,1314);
            s.Text("blast    /    96 x 96",1070,1614,17,INK,false,1);
            string[] effects={"bullet","enemy-bullet","shell"};
            for(int i=0;i<3;i++) {
                int x=1294+i*169;
                s.Slot(sprites[effects[i]],x,1314);
                s.Text(effects[i],x+48,1421,16,INK,false,1);
            }
            // Side-by-side mask test with a short stretch of asphalt.
            int[] ids={54,60,92,70,76,51,57,92,67,73};
            for(int i=0;i<10;i++)s.Stamp(atlas[ids[i]],1272+i%5*96,1471+i/5*96);
            s.Text("Water, asphalt and ice    /    5 x 2 cells",1512,1674,15,LABEL,false,1);
            s.Bar(48,1732,1728,1,RULE);
            s.Mark(48,1753,"05","blast-sheet");
            s.Text("576 x 96    /    SIX FRAMES",1776,1760,16,LABEL,false,-1);
            s.Checkers(48,1810,1728,288);
            s.Stamp(sprites["blast-sheet"],48,1810);
            for(int i=0;i<6;i++) {
                s.Bar(48+i*288,1801,2,9,GOLD);
                s.Text("0"+(i+1),58+i*288,1820,16,INK);
            }
            Write("sheet",s.page);
        }
    }
    // New five-cell studies. Each row uses real exported cells, no upscaled redraws.
    static Bitmap Study(int row) {
        int[][] plan={
            new[]{80,8,90,81,27, 24,81,80,82,88, 41,83,81,80,13},
            new[]{3,7,0,6,9, 1,4,5,0,3, 42,0,3,44,0},
            new[]{88,92,81,13,35, 83,92,80,81,80, 90,92,88,82,81}
        };
        Bitmap b=Canvas(160,96);
        for(int i=0;i<15;i++) Over(b,atlas[plan[row][i]],32*(i%5),32*(i/5));
        using(Bitmap player=Actor("player",row==2?1:0))Over(b,player,64,32);
        if(row==0)using(Bitmap enemy=Actor("enemy",3))Over(b,enemy,96,64);
        if(row==1)Over(b,sprites["barrel"],128,64);
        if(row==2) {
            using(Bitmap a=Actor("enemy",2))Over(b,a,0,32);
            using(Bitmap cross=Copy(atlas[80])){Cross(cross);Over(b,cross,128,64);}
        }
        return b;
    }
    static void Compare() {
        using(Board s=new Board(1416,1572)) {
            s.Bar(48,38,7,54,GOLD);
            s.Text("DRY SEASON",74,28,49,INK,true);
            s.Text("SCALE STUDY     /     5 x 3 CELLS     /     128 PX PER CELL",1368,53,18,INK,false,-1);
            s.Bar(48,121,1320,1,RULE);
            string[] refs={"fz-00300","fz-20600","fz-06600"};
            string[] caption={"Grass and cover","Sand and impact marks","Road and verge"};
            // All three captures have a 12-column viewport. Match the grid pitch,
            // not the full image dimensions or the bounding boxes of the tanks.
            float[] x={214.6f,211.5f,386.75f},y={660.5f,701.5f,387.5f};
            for(int i=0;i<3;i++) {
                int top=198+i*456;
                s.Text("REFERENCE    /    "+refs[i]+".png",48,top-39,19,LABEL);
                s.Text("ORIGINAL ART    /    "+caption[i],728,top-39,19,GOLD);
                string path=Path.Combine(Directory.GetParent(folder).FullName,"refs",refs[i]+".png");
                using(Bitmap r=new Bitmap(path)) {
                    float pitch=r.Width/12f;
                    s.g.InterpolationMode=InterpolationMode.HighQualityBicubic;
                    s.g.DrawImage(r,new RectangleF(48,top,640,384),
                        new RectangleF(x[i],y[i],5*pitch,3*pitch),GraphicsUnit.Pixel);
                }
                using(Bitmap b=Study(i))s.Stamp(b,728,top,4);
            }
            s.Text("Review only. The source crops appear here alone. Health bars belong to the game interface.",48,1519,18);
            Write("compare",s.page);
        }
    }
    public static void Review() {Sheet();Compare();}
}
