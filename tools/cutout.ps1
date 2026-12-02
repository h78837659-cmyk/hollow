# Flood-fills near-white background from the image border to transparent, saves PNG.
param([string]$In, [string]$Out)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Imaging; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class Cut {
  static bool Bg(byte[] p, int i){ int b=p[i],g=p[i+1],r=p[i+2]; int mn=Math.Min(r,Math.Min(g,b)), mx=Math.Max(r,Math.Max(g,b)); return mn>215 && mx-mn<30; }
  public static void Run(string inp, string outp){
    var src=new Bitmap(inp); double sc=Math.Min(1.0,640.0/src.Width); int w=(int)(src.Width*sc),h=(int)(src.Height*sc);
    var bmp=new Bitmap(w,h,PixelFormat.Format32bppArgb);
    using(var g=Graphics.FromImage(bmp)){ g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.DrawImage(src,0,0,w,h);}
    var d=bmp.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadWrite,PixelFormat.Format32bppArgb);
    var p=new byte[w*h*4]; Marshal.Copy(d.Scan0,p,0,p.Length);
    var seen=new bool[w*h]; var q=new Queue<int>();
    for(int x=0;x<w;x++){q.Enqueue(x);q.Enqueue((h-1)*w+x);} for(int y=0;y<h;y++){q.Enqueue(y*w);q.Enqueue(y*w+w-1);}
    while(q.Count>0){int k=q.Dequeue(); if(seen[k]||!Bg(p,k*4)) continue; seen[k]=true; p[k*4+3]=0;
      int x=k%w,y=k/w; if(x>0)q.Enqueue(k-1); if(x<w-1)q.Enqueue(k+1); if(y>0)q.Enqueue(k-w); if(y<h-1)q.Enqueue(k+w);}
    // soften the 1px rim next to removed background
    for(int y=1;y<h-1;y++)for(int x=1;x<w-1;x++){int k=y*w+x; if(seen[k])continue;
      if(seen[k-1]||seen[k+1]||seen[k-w]||seen[k+w]){int i=k*4; int mn=Math.Min(p[i],Math.Min(p[i+1],p[i+2])); if(mn>150) p[i+3]=(byte)Math.Max(0,Math.Min(255,(255-mn)*255/105));}}
    Marshal.Copy(p,0,d.Scan0,p.Length); bmp.UnlockBits(d); bmp.Save(outp,ImageFormat.Png);
  }
}
"@
[Cut]::Run($In, $Out)
