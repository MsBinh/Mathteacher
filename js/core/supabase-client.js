/* Chỉ kết nối dự án Supabase thử nghiệm; không dùng khóa quản trị. */
(() => {
  "use strict";
  const signedRoles=new Set(["admin","teacher","student"]);
  async function data(request) {
    const result=await request;
    if (result.error) throw Error(result.error.message);
    return result.data;
  }
  function normalizeLogin(value) {
    const login=String(value??"").trim();
    if (login.includes("@")) return login;
    if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(login)||login.includes("..")||login.endsWith(".")) throw Error("Nhập email hoặc mã đăng nhập hợp lệ.");
    return login.toLowerCase()+"@accounts.ntb.invalid";
  }
  async function signIn({projectUrl,publishableKey,email,password}) {
    let url;
    try { url=new URL(String(projectUrl??"").trim()); } catch { throw Error("URL dự án thử nghiệm không hợp lệ."); }
    const key=String(publishableKey??"").trim();
    if(url.protocol!=="https:" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) || url.port || url.username || url.password ||
       url.pathname!=="/" || url.search || url.hash || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
      throw Error("Chỉ chấp nhận URL supabase.co và khóa công khai sb_publishable_.");
    }
    const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm");
    const client=createClient(url.origin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    try {
      const auth=await data(client.auth.signInWithPassword({email:normalizeLogin(email),password}));
      const profile=await data(client.from("ntb_profiles").select("id,full_name,role").eq("id",auth.user.id).single());
      if(!profile||!signedRoles.has(profile.role)||profile.id!==auth.user.id) throw Error("Tài khoản chưa được cấp vai trò cho khu thử nghiệm.");
      return {client,profile};
    } catch(err) {
      await client.auth.signOut({scope:"local"}).catch(()=>{});
      throw err;
    }
  }
  window.NtbPilotAuth=Object.freeze({signIn,normalizeLogin,data,canTeach:profile=>["teacher","admin"].includes(profile?.role)});
})();
