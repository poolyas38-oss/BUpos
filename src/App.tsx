import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  LayoutDashboard, Package, ArrowDownToLine, ArrowUpFromLine, ShoppingCart,
  ScanLine, BarChart3, Settings, Search, Plus, Minus, Trash2, Camera,
  X, Check, AlertTriangle, Image as ImageIcon, Wallet, TrendingUp, Printer,
  Boxes, Receipt, Menu, ChevronRight, Sparkles
} from "lucide-react";

type Variant = { id: string; name: string; stock: number; price: number; cost: number; image?: string };
type Product = { id: string; name: string; category: string; unit: string; packSize?: number; variants: Variant[] };
type CartItem = { productId: string; variantId: string; name: string; variant: string; qty: number; price: number; cost?: number };
type Movement = { id: string; date: string; product: string; variant: string; type: "Masuk" | "Keluar" | "Penjualan"; qty: number; unit?: string; note: string };
type Sale = { id: string; date: string; total: number; method: string; items: CartItem[] };
type StoreProfile = { name: string; address: string; phone: string; cashier: string };

const starter: Product[] = [
  { id:"p1", name:"Air Mineral", category:"Minuman", unit:"pcs", variants:[
    {id:"v11",name:"600 ml",stock:32,price:4000,cost:2500},
    {id:"v12",name:"1,5 Liter",stock:18,price:7000,cost:4500}
  ]},
  { id:"p2", name:"Mi Instan", category:"Makanan", unit:"pcs", variants:[
    {id:"v21",name:"Goreng",stock:45,price:3500,cost:2600},
    {id:"v22",name:"Kuah Ayam",stock:28,price:3500,cost:2600}
  ]},
  { id:"p3", name:"Kopi Sachet", category:"Minuman", unit:"sachet", variants:[
    {id:"v31",name:"Kopi Susu",stock:60,price:2000,cost:1200},
    {id:"v32",name:"Kopi Hitam",stock:40,price:1800,cost:1000}
  ]}
];

const money = (n:number) => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const read = <T,>(key:string, fallback:T):T => { try { const v=localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } };
const uid = () => Math.random().toString(36).slice(2,10);
const today = () => new Date().toLocaleString("id-ID");

export default function App() {
  const [products,setProducts] = useState<Product[]>(()=>read("bupos-products",starter));
  const [movements,setMovements] = useState<Movement[]>(()=>read("bupos-movements",[]));
  const [sales,setSales] = useState<Sale[]>(()=>read("bupos-sales",[]));
  const [storeProfile,setStoreProfile] = useState<StoreProfile>(()=>read("bupos-store-profile",{name:"Toko Saya",address:"",phone:"",cashier:"Administrator"}));
  const [page,setPage] = useState("Dashboard");
  const [query,setQuery] = useState("");
  const [cart,setCart] = useState<CartItem[]>([]);
  const [modal,setModal] = useState<"product"|"variant"|"stock"|"scanner"|"payment"|null>(null);
  const [variantProductId,setVariantProductId] = useState("");
  const [variantForm,setVariantForm] = useState({name:"",price:"",cost:"",stock:""});
  const [selected,setSelected] = useState<{productId:string;variantId:string}|null>(null);
  const [qty,setQty] = useState(1);
  const [direction,setDirection] = useState<"Masuk"|"Keluar">("Masuk");
  const [cash,setCash] = useState("");
  const [method,setMethod] = useState("Tunai");
  const [notice,setNotice] = useState("");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [productForm,setProductForm] = useState({name:"",category:"Umum",unit:"pcs",variant:"Reguler",price:"",cost:"",stock:"",packSize:"1"});
  const [stockAsPack,setStockAsPack] = useState(false);
  const backupRef=useRef<HTMLInputElement>(null);
  const [scannerImage,setScannerImage] = useState<string>("");
  const [matches,setMatches] = useState<{product:Product;variant:Variant;score:number}[]>([]);
  const [cameraError,setCameraError] = useState("");
  const [cameraActive,setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream|null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(()=>{localStorage.setItem("bupos-products",JSON.stringify(products));},[products]);
  useEffect(()=>{localStorage.setItem("bupos-movements",JSON.stringify(movements));},[movements]);
  useEffect(()=>{localStorage.setItem("bupos-sales",JSON.stringify(sales));},[sales]);
  useEffect(()=>{localStorage.setItem("bupos-store-profile",JSON.stringify(storeProfile));},[storeProfile]);
  useEffect(()=>()=>{streamRef.current?.getTracks().forEach(t=>t.stop());},[]);

  const allVariants = useMemo(()=>products.flatMap(p=>p.variants.map(v=>({product:p,variant:v}))),[products]);
  const totalStock = allVariants.reduce((n,x)=>n+x.variant.stock,0);
  const lowStock = allVariants.filter(x=>x.variant.stock<=5).length;
  const todaySales = sales.filter(s=>new Date(s.date).toDateString()===new Date().toDateString());
  const revenue = todaySales.reduce((n,s)=>n+s.total,0);
  const filtered = products.filter(p=>(p.name+" "+p.category).toLowerCase().includes(query.toLowerCase()));

  const flash=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(""),2800);};
  const addMovement=(p:Product,v:Variant,type:"Masuk"|"Keluar"|"Penjualan",amount:number,note:string)=>{
    setMovements(old=>[{id:uid(),date:today(),product:p.name,variant:v.name,type,qty:amount,unit:p.unit,note},...old]);
  };
  const changeStock=()=>{
    if(!selected || qty<1) return;
    const p=products.find(x=>x.id===selected.productId); const v=p?.variants.find(x=>x.id===selected.variantId);
    if(!p||!v) return;
    const amount=direction==="Masuk"&&stockAsPack?qty*(p.packSize||1):qty;
    if(direction==="Keluar" && v.stock<amount){flash("Stok tidak mencukupi.");return;}
    const note=(document.getElementById("stock-note") as HTMLInputElement|null)?.value.trim()||"Penyesuaian manual";
    setProducts(old=>old.map(x=>x.id!==p.id?x:{...x,variants:x.variants.map(y=>y.id!==v.id?y:{...y,stock:y.stock+(direction==="Masuk"?amount:-amount)})}));
    addMovement(p,v,direction,amount,note);
    setModal(null);setQty(1);flash("Stok berhasil diperbarui.");
  };
  const addVariant=()=>{
    const p=products.find(x=>x.id===variantProductId);
    if(!p||!variantForm.name.trim()||Number(variantForm.price)<=0||Number(variantForm.stock)<0){flash("Lengkapi nama varian, harga, dan stok.");return;}
    const v:Variant={id:uid(),name:variantForm.name.trim(),price:Number(variantForm.price),cost:Number(variantForm.cost)||0,stock:Number(variantForm.stock)};
    setProducts(old=>old.map(x=>x.id===p.id?{...x,variants:[...x.variants,v]}:x));
    setVariantForm({name:"",price:"",cost:"",stock:""});
    setModal(null);flash("Varian berhasil ditambahkan.");
  };
  const addProduct=()=>{
    if(!productForm.name.trim()||!productForm.variant.trim()||Number(productForm.price)<=0||Number(productForm.stock)<0){flash("Lengkapi nama, varian, harga, dan stok.");return;}
    const p:Product={id:uid(),name:productForm.name.trim(),category:productForm.category,unit:productForm.unit,packSize:Math.max(1,Number(productForm.packSize)||1),variants:[{id:uid(),name:productForm.variant,stock:Number(productForm.stock),price:Number(productForm.price),cost:Number(productForm.cost)||0}]};
    setProducts(old=>[p,...old]);setProductForm({name:"",category:"Umum",unit:"pcs",variant:"Reguler",price:"",cost:"",stock:"",packSize:"1"});
    setModal(null);flash("Produk berhasil ditambahkan.");
  };
  const addCart=(p:Product,v:Variant)=>{
    setCart(old=>{const found=old.find(x=>x.variantId===v.id);if(found)return old.map(x=>x.variantId===v.id?{...x,qty:x.qty+1}:x);return [...old,{productId:p.id,variantId:v.id,name:p.name,variant:v.name,qty:1,price:v.price,cost:v.cost}];});
    flash(p.name+" ditambahkan ke keranjang.");
  };
  const total=cart.reduce((n,x)=>n+x.qty*x.price,0);
  const checkout=()=>{
    if(!cart.length)return;
    for(const item of cart){const v=products.find(p=>p.id===item.productId)?.variants.find(v=>v.id===item.variantId);if(!v||v.stock<item.qty){flash("Stok tidak cukup untuk "+item.name);return;}}
    const sale:Sale={id:"BU-"+Date.now().toString().slice(-8),date:new Date().toISOString(),total,method,items:cart.map(i=>({...i,cost:products.find(p=>p.id===i.productId)?.variants.find(v=>v.id===i.variantId)?.cost??i.cost??0}))};
    setProducts(old=>old.map(p=>({...p,variants:p.variants.map(v=>{const item=cart.find(i=>i.variantId===v.id);return item?{...v,stock:v.stock-item.qty}:v;})})));
    cart.forEach(item=>{const p=products.find(x=>x.id===item.productId)!;const v=p.variants.find(x=>x.id===item.variantId)!;addMovement(p,v,"Penjualan",item.qty,"Transaksi "+sale.id);});
    setSales(old=>[sale,...old]);setCart([]);setModal(null);setCash("");flash("Transaksi "+sale.id+" berhasil disimpan.");
  };

  const printReceipt=function printReceipt(sale: Sale) {
  const popup = window.open("", "_blank", "width=420,height=720");
  if (!popup) { flash("Izinkan pop-up untuk mencetak struk."); return; }
  const safe = (value: string) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
  const rows = sale.items.map(item => "<tr><td>" + safe(item.name) + "<small>" + safe(item.variant) + " · " + item.qty + " x " + money(item.price) + "</small></td><td>" + money(item.qty * item.price) + "</td></tr>").join("");
  const html = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Struk</title><style>body{font:13px Arial;width:300px;margin:20px auto;color:#172033}.center{text-align:center}.muted,small{color:#64748b;font-size:11px}hr{border:0;border-top:1px dashed #94a3b8;margin:12px 0}table{width:100%;border-collapse:collapse}td{padding:7px 0;vertical-align:top}td:last-child{text-align:right;white-space:nowrap}small{display:block;margin-top:3px}.total{font-size:17px;font-weight:bold}.footer{text-align:center;font-size:11px;margin-top:18px}</style></head><body><div class="center"><h2>' + safe(storeProfile.name||"Toko Saya") + '</h2><div class="muted">' + safe(storeProfile.address) + '<br>' + safe(storeProfile.phone) + '</div><div class="muted">Terima kasih telah berbelanja</div></div><hr><div class="muted">Kasir: ' + safe(storeProfile.cashier||"Administrator") + '<br>No. transaksi: ' + safe(sale.id) + '<br>Tanggal: ' + new Date(sale.date).toLocaleString("id-ID") + '<br>Pembayaran: ' + safe(sale.method) + '</div><hr><table>' + rows + '</table><hr><table><tr class="total"><td>TOTAL</td><td>' + money(sale.total) + '</td></tr></table><div class="footer">Simpan struk ini sebagai bukti transaksi.<br>Dicetak melalui BUpos</div><script>window.onload=()=>window.print()</script></body></html>';
  popup.document.write(html);
  popup.document.close();
};

  const openCamera=async()=>{
    setCameraError("");
    try{const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});streamRef.current=stream;if(videoRef.current)videoRef.current.srcObject=stream;setCameraActive(true);}
    catch{setCameraError("Kamera tidak dapat dibuka. Izinkan akses kamera atau unggah foto produk.");}
  };
  const stopCamera=()=>{streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;setCameraActive(false);};
  const compareImage=async(data:string)=>{
    setScannerImage(data);
    const target=await imageHistogram(data);
    const scored=await Promise.all(allVariants.filter(x=>x.variant.image).map(async x=>({product:x.product,variant:x.variant,score:similarity(target,await imageHistogram(x.variant.image!))})));
    setMatches(scored.sort((a,b)=>b.score-a.score).slice(0,5));
  };
  const imageHistogram=(src:string):Promise<number[]>=>new Promise(resolve=>{
    const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=24;c.height=24;const ctx=c.getContext("2d")!;ctx.drawImage(img,0,0,24,24);const d=ctx.getImageData(0,0,24,24).data;const bins=Array(24).fill(0);for(let i=0;i<d.length;i+=4){const r=Math.floor(d[i]/64),g=Math.floor(d[i+1]/64),b=Math.floor(d[i+2]/64);bins[r*4+g]+=1;bins[16+b]+=1;}const sum=bins.reduce((a,b)=>a+b,0)||1;resolve(bins.map(x=>x/sum));};img.onerror=()=>resolve(Array(24).fill(0));img.src=src;
  });
  const similarity=(a:number[],b:number[])=>Math.max(0,1-a.reduce((n,x,i)=>n+Math.abs(x-b[i]),0)/2)*100;
  const capture=()=>{
    const video=videoRef.current;if(!video)return;
    const c=document.createElement("canvas");c.width=video.videoWidth;c.height=video.videoHeight;c.getContext("2d")?.drawImage(video,0,0);compareImage(c.toDataURL("image/jpeg",.85));stopCamera();
  };
  const uploadReference=(productId:string,variantId:string,file:File)=>{
    const reader=new FileReader();reader.onload=()=>setProducts(old=>old.map(p=>p.id!==productId?p:{...p,variants:p.variants.map(v=>v.id!==variantId?v:{...v,image:String(reader.result)})}));reader.readAsDataURL(file);
  };

  const nav=[["Dashboard",LayoutDashboard],["Produk",Package],["Stok Masuk",ArrowDownToLine],["Stok Keluar",ArrowUpFromLine],["Kasir",ShoppingCart],["Scan Gambar",ScanLine],["Laporan",BarChart3],["Pengaturan",Settings]] as const;
  const heading=page==="Dashboard"?"Ringkasan usaha":page==="Produk"?"Manajemen produk":page==="Stok Masuk"||page==="Stok Keluar"?"Pergerakan stok":page==="Kasir"?"Kasir / POS":page==="Scan Gambar"?"Pindai produk dengan gambar":page;
  const openStock=(type:"Masuk"|"Keluar",p?:Product,v?:Variant)=>{setDirection(type);setStockAsPack(false);setSelected(p&&v?{productId:p.id,variantId:v.id}:null);setQty(1);setModal("stock");};
  const selectedProduct=selected?products.find(p=>p.id===selected.productId):undefined;
  const selectedVariant=selectedProduct?.variants.find(v=>v.id===selected?.variantId);

  return <div className="app-shell">
    <aside className={mobileOpen?"sidebar open":"sidebar"}>
      <div className="brand"><div className="brand-mark">BU</div><div><b>BUpos</b><small>SMART POINT OF SALE</small></div><button className="mobile-close" onClick={()=>setMobileOpen(false)}><X size={18}/></button></div>
      <div className="store-chip"><span className="store-dot"/> {storeProfile.name||"Toko Saya"} <span className="live">ONLINE</span></div>
      <div className="nav-label">MENU UTAMA</div>
      <nav>{nav.map(([label,Icon])=><button key={label} className={page===label?"nav-item active":"nav-item"} onClick={()=>{setPage(label);setMobileOpen(false);}}><Icon size={18}/><span>{label}</span>{page===label&&<ChevronRight size={15} className="nav-arrow"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><Sparkles size={18}/><b>BUpos Smart</b><p>Kelola toko lebih mudah, cepat, dan teratur.</p></div><div className="profile"><div className="avatar">{(storeProfile.cashier||"A").slice(0,1).toUpperCase()}</div><div><b>{storeProfile.cashier||"Administrator"}</b><small>Kasir</small></div></div></div>
    </aside>
    {mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>}
    <main className="main">
      <header className="topbar"><button className="menu-toggle" onClick={()=>setMobileOpen(true)}><Menu/></button><div><span className="crumb">BUpos / </span><b>{page}</b></div><div className="top-actions"><span className="today-label">{new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long"})}</span><div className="avatar small">{(storeProfile.cashier||"A").slice(0,1).toUpperCase()}</div></div></header>
      <div className="content">
        <div className="page-heading"><div><span className="eyebrow">BUpos SMART MANAGEMENT</span><h1>{heading}</h1><p>Kelola operasional toko Anda dalam satu tempat.</p></div>{page==="Produk"&&<button className="primary-btn" onClick={()=>setModal("product")}><Plus size={17}/> Tambah produk</button>}{page==="Kasir"&&<button className="primary-btn" onClick={()=>setPage("Scan Gambar")}><ScanLine size={17}/> Scan gambar</button>}</div>
        {notice&&<div className="toast"><Check size={16}/>{notice}</div>}
        {page==="Dashboard"&&<><section className="hero"><div><span className="hero-tag">✦ SMART BUSINESS OVERVIEW</span><h2>Selamat datang di BUpos!</h2><p>Pantau penjualan dan stok toko Anda dengan lebih praktis.</p></div><div className="hero-art"><div className="hero-circle c1"/><div className="hero-circle c2"/><Boxes size={66}/></div></section>
          <div className="stats-grid"><Stat icon={<Wallet/>} label="Penjualan hari ini" value={money(revenue)} tone="blue"/><Stat icon={<Receipt/>} label="Transaksi hari ini" value={String(todaySales.length)} tone="green"/><Stat icon={<Boxes/>} label="Total stok eceran" value={String(totalStock)+" pcs"} tone="purple"/><Stat icon={<AlertTriangle/>} label="Varian stok menipis" value={String(lowStock)} tone="orange"/></div>
          <div className="dashboard-grid"><section className="panel"><div className="panel-head"><div><h3>Aktivitas stok terbaru</h3><p>Catatan pergerakan persediaan</p></div><button className="text-btn" onClick={()=>setPage("Stok Masuk")}>Lihat semua <ChevronRight size={15}/></button></div><MovementList movements={movements.slice(0,6)}/></section><section className="panel"><div className="panel-head"><div><h3>Stok perlu diperhatikan</h3><p>Varian dengan stok 5 atau kurang</p></div></div>{allVariants.filter(x=>x.variant.stock<=5).length===0?<div className="empty compact"><Check/><b>Stok aman</b><p>Belum ada varian yang menipis.</p></div>:allVariants.filter(x=>x.variant.stock<=5).map(x=><div className="low-row" key={x.variant.id}><div><b>{x.product.name}</b><small>{x.variant.name}</small></div><span className="warning-pill">{x.variant.stock} {x.product.unit}</span></div>)}</section></div>
        </>}
        {page==="Produk"&&<section className="panel"><div className="toolbar"><div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari nama produk atau kategori..."/></div><span className="muted">{products.length} produk · {allVariants.length} varian</span></div><div className="product-list">{filtered.map(p=><div className="product-row" key={p.id}><div className="product-icon"><Package/></div><div className="product-info"><b>{p.name}</b><small>{p.category} · {p.variants.length} varian</small><div className="variant-chips">{p.variants.map(v=><span key={v.id}>{v.name}: <b>{v.stock} {p.unit}</b></span>)}</div></div><div className="product-actions"><button className="text-btn" onClick={()=>{setVariantProductId(p.id);setModal("variant");}}>+ Varian</button>{p.variants.map(v=><div className="variant-action" key={v.id}><span>{money(v.price)}</span><button className="icon-btn" title="Stok masuk" onClick={()=>openStock("Masuk",p,v)}><ArrowDownToLine size={16}/></button><button className="icon-btn" title="Stok keluar" onClick={()=>openStock("Keluar",p,v)}><ArrowUpFromLine size={16}/></button><label className="icon-btn image-upload" title="Foto referensi gambar"><ImageIcon size={16}/><input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadReference(p.id,v.id,e.target.files[0])}/></label></div>)}</div></div>)}</div>{filtered.length===0&&<div className="empty"><Package/><b>Produk tidak ditemukan</b><p>Coba kata kunci lain atau tambahkan produk baru.</p></div>}</section>}
        {(page==="Stok Masuk"||page==="Stok Keluar")&&<section className="panel"><div className="panel-head"><div><h3>Riwayat pergerakan stok</h3><p>Setiap varian dicatat secara terpisah dalam satuan eceran.</p></div><button className="primary-btn" onClick={()=>openStock(page==="Stok Masuk"?"Masuk":"Keluar")}><Plus size={16}/> Catat stok {page==="Stok Masuk"?"masuk":"keluar"}</button></div><MovementList movements={movements.filter(m=>page==="Stok Masuk"?m.type==="Masuk":m.type!=="Masuk")}/></section>}
        {page==="Kasir"&&<div className="pos-layout"><section className="panel"><div className="toolbar"><div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari produk..."/></div><button className="soft-btn" onClick={()=>setPage("Scan Gambar")}><ScanLine size={16}/> Scan gambar</button></div><div className="pos-products">{products.filter(p=>(p.name+" "+p.category).toLowerCase().includes(query.toLowerCase())).map(p=><div className="pos-product" key={p.id}><b>{p.name}</b><small>{p.category}</small>{p.variants.map(v=><button key={v.id} disabled={v.stock<1} className="pos-variant" onClick={()=>addCart(p,v)}><span>{v.name}<small>{v.stock} tersedia</small></span><b>{money(v.price)}</b><Plus size={15}/></button>)}</div>)}</div></section><section className="panel cart-panel"><div className="panel-head"><div><h3><ShoppingCart size={18}/> Keranjang</h3><p>{cart.reduce((n,x)=>n+x.qty,0)} barang</p></div><button className="text-btn" onClick={()=>setCart([])}>Kosongkan</button></div>{cart.length===0?<div className="empty"><ShoppingCart/><b>Keranjang masih kosong</b><p>Pilih produk untuk memulai transaksi.</p></div>:<div className="cart-list">{cart.map(item=><div className="cart-row" key={item.variantId}><div><b>{item.name}</b><small>{item.variant} · {money(item.price)}</small></div><div className="qty-control"><button onClick={()=>setCart(old=>old.map(x=>x.variantId===item.variantId?{...x,qty:Math.max(1,x.qty-1)}:x))}><Minus size={13}/></button><b>{item.qty}</b><button onClick={()=>setCart(old=>old.map(x=>x.variantId===item.variantId?{...x,qty:x.qty+1}:x))}><Plus size={13}/></button></div><b>{money(item.qty*item.price)}</b><button className="delete-btn" onClick={()=>setCart(old=>old.filter(x=>x.variantId!==item.variantId))}><Trash2 size={15}/></button></div>)}</div>}<div className="cart-total"><div><span>Subtotal</span><b>{money(total)}</b></div><div className="grand-total"><span>Total pembayaran</span><strong>{money(total)}</strong></div><button className="primary-btn checkout-btn" disabled={!cart.length} onClick={()=>setModal("payment")}>Lanjut pembayaran <ChevronRight size={17}/></button></div></section></div>}
        {page==="Scan Gambar"&&<section className="panel scanner-panel"><div className="panel-head"><div><h3><ScanLine size={19}/> Pengenalan produk visual</h3><p>Bandingkan foto kamera dengan foto referensi varian yang tersimpan.</p></div><span className="beta-pill">BETA</span></div><div className="scanner-layout"><div className="camera-box">{scannerImage?<img src={scannerImage} alt="Hasil foto pemindaian"/>:<div className="camera-placeholder"><Camera size={42}/><b>Arahkan kamera ke produk</b><p>Gunakan foto produk dengan pencahayaan yang cukup.</p></div>}<video ref={videoRef} autoPlay playsInline className={cameraActive?"camera-video":"hidden"}/></div><div className="scanner-controls"><button className="primary-btn" onClick={openCamera}><Camera size={17}/> Buka kamera</button><button className="soft-btn" onClick={capture} disabled={!cameraActive}><ScanLine size={17}/> Ambil gambar</button><button className="soft-btn" onClick={()=>fileRef.current?.click()}><ImageIcon size={17}/> Unggah gambar</button><input ref={fileRef} hidden type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){const r=new FileReader();r.onload=()=>compareImage(String(r.result));r.readAsDataURL(f);}}}/>{cameraError&&<p className="error-text">{cameraError}</p>}<div className="hint-box"><Sparkles size={17}/><p><b>Catatan:</b> hasil awal memakai kemiripan histogram warna, bukan model AI semantik. Foto referensi varian perlu ditambahkan dari menu Produk. Produk tetap harus dikonfirmasi kasir.</p></div></div></div>{matches.length>0&&<div className="match-list"><h4>Hasil kemiripan visual</h4>{matches.map(m=><div className="match-row" key={m.variant.id}><div><b>{m.product.name}</b><small>{m.variant.name}</small></div><span>{Math.round(m.score)}% mirip</span><button className="soft-btn" onClick={()=>{addCart(m.product,m.variant);setPage("Kasir");}}>Pilih produk</button></div>)}</div>}</section>}
        {page==="Laporan"&&<><div className="stats-grid"><Stat icon={<TrendingUp/>} label="Total omzet tercatat" value={money(sales.reduce((n,s)=>n+s.total,0))} tone="blue"/><Stat icon={<Receipt/>} label="Jumlah transaksi" value={String(sales.length)} tone="green"/><Stat icon={<Boxes/>} label="Total unit terjual" value={String(sales.reduce((n,s)=>n+s.items.reduce((a,i)=>a+i.qty,0),0))} tone="purple"/><Stat icon={<Wallet/>} label="Estimasi laba kotor" value={money(sales.reduce((n,s)=>n+s.items.reduce((a,i)=>{const cost=i.cost??products.find(p=>p.id===i.productId)?.variants.find(v=>v.id===i.variantId)?.cost??0;return a+(i.price-cost)*i.qty;},0),0))} tone="orange"/></div><section className="panel sales-history"><div className="panel-head"><div><h3>Riwayat transaksi</h3><p>Daftar transaksi tersimpan di perangkat ini.</p></div><button className="primary-btn" disabled={!sales.length} onClick={()=>{const rows=[["ID Transaksi","Tanggal","Produk","Varian","Jumlah","Harga Satuan","Subtotal Item","Total Transaksi","Metode Pembayaran"]];sales.forEach(s=>s.items.forEach(i=>rows.push([s.id,new Date(s.date).toLocaleString("id-ID"),i.name,i.variant,String(i.qty),String(i.price),String(i.qty*i.price),String(s.total),s.method])));const csv="\\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(";")).join("\\r\\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download="BUpos-laporan-penjualan.csv";a.click();URL.revokeObjectURL(url);}}><ArrowDownToLine size={16}/> Ekspor CSV</button></div>{sales.length===0?<div className="empty compact"><Receipt/><b>Belum ada transaksi</b><p>Transaksi yang selesai akan tampil di sini.</p></div>:<div className="sales-table-wrap"><table className="sales-table"><thead><tr><th>ID transaksi</th><th>Tanggal</th><th>Item</th><th>Pembayaran</th><th>Total</th><th>Aksi</th></tr></thead><tbody>{sales.map(s=><tr key={s.id}><td><b>{s.id}</b></td><td>{new Date(s.date).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"})}</td><td>{s.items.reduce((n,i)=>n+i.qty,0)} item · {s.items.map(i=>i.name+" ("+i.variant+")").join(", ")}</td><td>{s.method}</td><td><b>{money(s.total)}</b></td><td><button className="icon-btn receipt-print-btn" title="Cetak struk" onClick={()=>printReceipt(s)}><Printer size={16}/></button></td></tr>)}</tbody></table></div>}</section></>}
        {page==="Pengaturan"&&<><section className="panel"><div className="panel-head"><div><h3>Profil toko & struk</h3><p>Informasi ini akan dicetak pada setiap struk transaksi.</p></div></div><div className="form-grid"><label>Nama toko<input value={storeProfile.name} onChange={e=>setStoreProfile({...storeProfile,name:e.target.value})} placeholder="Contoh: Toko Berkah"/></label><label>Nomor telepon<input value={storeProfile.phone} onChange={e=>setStoreProfile({...storeProfile,phone:e.target.value})} placeholder="Nomor telepon toko"/></label><label>Nama kasir<input value={storeProfile.cashier} onChange={e=>setStoreProfile({...storeProfile,cashier:e.target.value})} placeholder="Nama kasir"/></label><label>Alamat toko<input value={storeProfile.address} onChange={e=>setStoreProfile({...storeProfile,address:e.target.value})} placeholder="Alamat lengkap toko"/></label></div></section><section className="panel"><div className="panel-head"><div><h3>Pengaturan BUpos</h3><p>Pengaturan dasar aplikasi</p></div></div><div className="settings-row"><div><b>Penyimpanan perangkat</b><small>Data tahap awal disimpan di browser ini (localStorage).</small></div><span className="status-pill">Aktif</span></div><div className="settings-row"><div><b>Database online</b><small>Integrasi Supabase belum dikonfigurasi.</small></div><span className="beta-pill">Belum aktif</span></div><div className="settings-row"><div><b>Pengenalan gambar AI</b><small>Versi awal menggunakan kemiripan warna sederhana.</small></div><span className="beta-pill">Tahap awal</span></div><button className="soft-btn" onClick={()=>{const data={version:1,exportedAt:new Date().toISOString(),products,movements,sales,storeProfile};const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.download="bupos-backup.json";a.click();URL.revokeObjectURL(a.href);}}>Unduh backup data (JSON)</button><button className="soft-btn" onClick={()=>backupRef.current?.click()}>Pulihkan backup JSON</button><input ref={backupRef} hidden type="file" accept="application/json,.json" onChange={e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(String(reader.result));if(!Array.isArray(data.products)||!Array.isArray(data.movements)||!Array.isArray(data.sales))throw new Error("Format tidak cocok");if(!window.confirm("Pulihkan backup? Data BUpos di perangkat ini akan diganti."))return;setProducts(data.products);setMovements(data.movements);setSales(data.sales);if(data.storeProfile)setStoreProfile({...storeProfile,...data.storeProfile});flash("Backup berhasil dipulihkan.");}catch{flash("File backup tidak valid.");}e.target.value="";};reader.readAsText(file);}}/></section></>}
      </div>
    </main>
    {modal&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setModal(null)}><div className="modal"><div className="modal-head"><div><span className="eyebrow">BUpos SMART</span><h2>{modal==="product"?"Tambah produk":modal==="variant"?"Tambah varian":modal==="stock"?"Catat stok "+direction.toLowerCase():"Pembayaran transaksi"}</h2></div><button className="icon-btn" onClick={()=>setModal(null)}><X/></button></div>
      {modal==="product"&&<div className="form-grid"><label>Nama produk<input value={productForm.name} onChange={e=>setProductForm({...productForm,name:e.target.value})} placeholder="Contoh: Minuman sachet"/></label><label>Kategori<input value={productForm.category} onChange={e=>setProductForm({...productForm,category:e.target.value})}/></label><label>Nama varian<input value={productForm.variant} onChange={e=>setProductForm({...productForm,variant:e.target.value})}/></label><label>Satuan eceran<input value={productForm.unit} onChange={e=>setProductForm({...productForm,unit:e.target.value})}/></label><label>Harga modal (Rp)<input type="number" value={productForm.cost} onChange={e=>setProductForm({...productForm,cost:e.target.value})}/></label><label>Harga jual (Rp)<input type="number" value={productForm.price} onChange={e=>setProductForm({...productForm,price:e.target.value})}/></label><label>Isi per kemasan (eceran)<input type="number" min="1" value={productForm.packSize} onChange={e=>setProductForm({...productForm,packSize:e.target.value})}/></label><label>Stok awal (satuan eceran)<input type="number" min="0" value={productForm.stock} onChange={e=>setProductForm({...productForm,stock:e.target.value})}/></label><button className="primary-btn full" onClick={addProduct}><Check size={17}/> Simpan produk</button></div>}
      {modal==="variant"&&<div className="form-grid"><label>Produk<input value={products.find(p=>p.id===variantProductId)?.name||""} disabled/></label><label>Nama varian<input value={variantForm.name} onChange={e=>setVariantForm({...variantForm,name:e.target.value})} placeholder="Contoh: Rasa original"/></label><label>Harga modal (Rp)<input type="number" value={variantForm.cost} onChange={e=>setVariantForm({...variantForm,cost:e.target.value})}/></label><label>Harga jual (Rp)<input type="number" value={variantForm.price} onChange={e=>setVariantForm({...variantForm,price:e.target.value})}/></label><label>Stok awal<input type="number" min="0" value={variantForm.stock} onChange={e=>setVariantForm({...variantForm,stock:e.target.value})}/></label><button className="primary-btn full" onClick={addVariant}><Check size={17}/> Simpan varian</button></div>}{modal==="stock"&&<div className="form-grid"><label>Pilih produk<select value={selected?.productId||""} onChange={e=>{const p=products.find(x=>x.id===e.target.value);setSelected(p?{productId:p.id,variantId:p.variants[0]?.id||""}:null);}}><option value="">Pilih produk</option>{products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label><label>Pilih varian<select value={selected?.variantId||""} onChange={e=>selected&&setSelected({...selected,variantId:e.target.value})}><option value="">Pilih varian</option>{selectedProduct?.variants.map(v=><option key={v.id} value={v.id}>{v.name} (stok: {v.stock})</option>)}</select></label><label>Jumlah {direction==="Masuk"&&stockAsPack?"kemasan":selectedProduct?.unit||"unit"}<input type="number" min="1" value={qty} onChange={e=>setQty(Math.max(1,Number(e.target.value)||1))}/></label><label>Keterangan<input id="stock-note" placeholder="Contoh: pembelian pemasok"/></label>{direction==="Masuk"&&<label className="check-field"><input type="checkbox" checked={stockAsPack} onChange={e=>setStockAsPack(e.target.checked)}/> Jumlah yang dimasukkan berupa kemasan ({selectedProduct?.packSize||1} {selectedProduct?.unit||"unit"} per kemasan)</label>}<div className="stock-preview">Stok bertambah: <b>{direction==="Masuk"&&stockAsPack?qty*(selectedProduct?.packSize||1):qty} {selectedProduct?.unit||"unit"}</b></div><button className="primary-btn full" disabled={!selectedVariant} onClick={changeStock}><Check size={17}/> Simpan perubahan stok</button></div>}
      {modal==="payment"&&<div className="form-grid"><div className="payment-total"><span>Total tagihan</span><strong>{money(total)}</strong></div><label>Metode pembayaran<select value={method} onChange={e=>setMethod(e.target.value)}><option>Tunai</option><option>Transfer bank</option><option>QRIS (dicatat manual)</option></select></label>{method==="Tunai"&&<><label>Uang diterima (Rp)<input type="number" value={cash} onChange={e=>setCash(e.target.value)} placeholder="Masukkan nominal"/></label><div className="change-row"><span>Kembalian</span><b>{money(Math.max(0,(Number(cash)||0)-total))}</b></div></>}<button className="primary-btn full" disabled={method==="Tunai"&&Number(cash)<total} onClick={checkout}><Check size={17}/> Selesaikan transaksi</button></div>}
    </div></div>}
  </div>;
}

function Stat({icon,label,value,tone}:{icon:ReactNode;label:string;value:string;tone:string}){
  return <div className="stat-card"><div className={"stat-icon "+tone}>{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>;
}
function MovementList({movements}:{movements:Movement[]}){
  if(!movements.length)return <div className="empty compact"><Boxes/><b>Belum ada pergerakan stok</b><p>Aktivitas stok akan muncul di sini.</p></div>;
  return <div className="movement-list">{movements.map(m=><div className="movement-row" key={m.id}><div className={"movement-icon "+(m.type==="Masuk"?"in":"out")}>{m.type==="Masuk"?<ArrowDownToLine size={17}/>:<ArrowUpFromLine size={17}/>}</div><div className="movement-info"><b>{m.product} · {m.variant}</b><small>{m.date} · {m.note}</small></div><div className={m.type==="Masuk"?"movement-qty positive":"movement-qty"}>{m.type==="Masuk"?"+":"−"}{m.qty} {m.unit||"unit"}</div></div>)}</div>;
}