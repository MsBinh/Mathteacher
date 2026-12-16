// WEBMRBINH Supabase pilot only. Never use this endpoint for Firebase users.
import { createClient } from 'npm:@supabase/supabase-js@2.89.0';

const SITE = 'https://nguyenthanhbinhedu.online';
const cors = {
  'Access-Control-Allow-Origin': SITE,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Max-Age': '600',
  'Vary': 'Origin',
};
const baseHeaders = { ...cors, 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' };
const reply = (status: number, payload: object) => new Response(JSON.stringify(payload), {
  status, headers: { ...baseHeaders, 'Content-Type': 'application/json; charset=utf-8' },
});
class Rejection extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const CODE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const DOMAIN = 'accounts.ntb.invalid';
const encoder = new TextEncoder();
type Body = Record<string, unknown>;
const str = (x: unknown) => typeof x === 'string' ? x.trim() : '';
const label = (x: unknown, max: number) => {
  const s = str(x).normalize('NFC');
  if (!s || s.length > max || /[\u0000-\u001f\u007f]/.test(s)) {
    throw new Rejection(400, 'Họ tên hoặc tên lớp không hợp lệ.');
  }
  return s;
};
const password = (x: unknown) => {
  if (typeof x !== 'string' || x.length < 12 || x.length > 64 || encoder.encode(x).length > 72 ||
    /[\u0000-\u001f\u007f]/.test(x) || !/[A-Z]/.test(x) || !/[a-z]/.test(x) || !/[0-9]/.test(x)) {
    throw new Rejection(400, 'Mật khẩu cần 12–64 ký tự, có chữ hoa, chữ thường và chữ số (tối đa 72 byte).');
  }
  return x;
};
const textUuid = (x: unknown, description: string) => {
  const s = str(x);
  if (!UUID.test(s)) throw new Rejection(400, description);
  return s.toLowerCase();
};
async function readBody(req: Request): Promise<Body> {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type') || '')) {
    throw new Rejection(415, 'Yêu cầu phải dùng JSON.');
  }
  if (Number(req.headers.get('content-length')) > 8192) throw new Rejection(413, 'Yêu cầu quá lớn.');
  const reader = req.body?.getReader();
  if (!reader) throw new Rejection(400, 'Thiếu nội dung yêu cầu.');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let contents = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 8192) {
        await reader.cancel().catch(() => {});
        throw new Rejection(413, 'Yêu cầu quá lớn.');
      }
      contents += decoder.decode(value, { stream: true });
    }
    contents += decoder.decode();
    const json: unknown = JSON.parse(contents);
    if (!json || typeof json !== 'object' || Array.isArray(json)) throw new Error();
    return json as Body;
  } catch (error) {
    if (error instanceof Rejection) throw error;
    throw new Rejection(400, 'Nội dung JSON không hợp lệ.');
  } finally {
    reader.releaseLock();
  }
}
const digest = async (v: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(v))), b=>b.toString(16).padStart(2,'0')).join('');
const randomHex = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b=>b.toString(16).padStart(2,'0')).join('');
const authOptions = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
Deno.serve(async (req) => {
  if (req.headers.get('origin') !== SITE) return reply(403, { ok: false, message: 'Nguồn truy cập không được phép.' });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: baseHeaders });
  if (req.method !== 'POST') return reply(405, { ok: false, message: 'Phương thức không được hỗ trợ.' });
  try {
    const b = await readBody(req);
    const action = b.action;
    const token = req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i)?.[1];

    const url = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !anonKey || !serviceKey) throw new Rejection(503, 'Khu quản trị chưa sẵn sàng.');
    const service = createClient(url, serviceKey, authOptions);
    if (action === 'activate') {
      const code = str(b.code), login = str(b.loginCode), nextPassword = password(b.password);
      const bad = () => new Rejection(400, 'Mã kích hoạt không hợp lệ, đã dùng hoặc hết hạn.');
      if (!CODE.test(login) || !/^[a-f0-9]{48}$/.test(code) || code === nextPassword) throw bad();
      const p_hash = await digest(code);
      const claim = await service.rpc('ntb_activation_claim', {p_login_code:login,p_hash});
      if (claim.error) throw new Rejection(503, 'Chưa kích hoạt được. Hãy liên hệ giáo viên.');
      if (!claim.data) throw bad();
      const upd = await service.auth.admin.updateUserById(claim.data, {password:nextPassword});
      if (upd.error) throw new Rejection(503, 'Chưa đặt được mật khẩu. Hãy liên hệ giáo viên để được hỗ trợ.');
      const complete = await service.rpc('ntb_activation_finish', {p_user_id:claim.data,p_hash});
      if (complete.error || complete.data !== true) throw new Rejection(503, 'Chưa xác nhận được kích hoạt. Hãy liên hệ giáo viên.');
      return reply(200,{ok:true});
    }
    if (!token || token.length > 8192) throw new Rejection(401, 'Cần đăng nhập lại.');
    const caller = createClient(url, anonKey, {
      ...authOptions, global: { headers: { Authorization: 'Bearer ' + token } },
    });
    // Auth verifies the signed user's token, not an unverified claim or a UI badge.
    const { data: identity, error: identityError } = await caller.auth.getUser(token);
    if (identityError || !identity.user || identity.user.is_anonymous) throw new Rejection(401, 'Cần đăng nhập lại.');
    const actorId = identity.user.id;
    const owner = await caller.rpc('ntb_is_owner');
    if (owner.error) throw new Rejection(503, 'Không kiểm tra được quyền quản trị.');
    if (owner.data !== true) throw new Rejection(403, 'Chỉ chủ tài khoản quản trị được sử dụng chức năng này.');

    if (action === 'me') return reply(200, { ok: true, userId: actorId });
    if (action === 'list') {
      const roster = await service.rpc('ntb_admin_list');
      if (roster.error || !Array.isArray(roster.data?.accounts) || !Array.isArray(roster.data?.classes)) {
        throw new Rejection(503, 'Không tải được danh sách. Vui lòng thử lại.');
      }
      // Select only UI columns; never forward arbitrary RPC or Auth attributes.
      const accounts = roster.data.accounts.map((a: Body) => ({
        userId: a.userId, fullName: a.fullName, loginCode: a.loginCode, email: a.email,
        role: a.role, classId: a.classId, locked: a.locked,
      }));
      const classes = roster.data.classes.map((c: Body) => ({ id: c.id, name: c.name }));
      return reply(200, { ok: true, accounts, classes });
    }
    const audit = async (target: string, op: string) => {
      const entry = await service.rpc('ntb_admin_audit', {
        p_actor_id: actorId, p_target_id: target, p_action: op,
      });
      return !entry.error;
    };
    if (action === 'create') {
      const fullName = label(b.fullName, 120);
      const role = b.role;
      if (role !== 'teacher' && role !== 'student') throw new Rejection(400, 'Vai trò không hợp lệ.');
      const loginCode = str(b.loginCode);
      const email = str(b.email).toLowerCase();
      if (loginCode && (!CODE.test(loginCode) || loginCode.includes('..') || loginCode.endsWith('.'))) {
        throw new Rejection(400, 'Mã đăng nhập chỉ dùng chữ, số, dấu chấm, gạch dưới hoặc gạch ngang; tối đa 64 ký tự.');
      }
      if (email && (!EMAIL.test(email) || email.length > 254 || email.endsWith('@' + DOMAIN))) {
        throw new Rejection(400, 'Email không hợp lệ.');
      }
      if (!loginCode && !email) throw new Rejection(400, 'Cần mã đăng nhập hoặc email.');
      const activation = b.activation === true;
      if (activation && (role !== 'student' || !loginCode || email)) throw new Rejection(400, 'Kích hoạt bằng mã chỉ áp dụng cho học sinh dùng mã đăng nhập.');
      const activationCode = activation ? randomHex() : null;
      const hash = activationCode ? await digest(activationCode) : null;
      const pwd = activation ? 'Aa1!' + randomHex() : password(b.password);
      const classId = str(b.classId) ? textUuid(b.classId, 'Mã lớp không hợp lệ.') : null;
      const className = str(b.className) ? label(b.className, 120) : null;
      if ((classId && className) || (!classId && !className) || (role === 'student' && !classId)) {
        throw new Rejection(400, 'Hãy chọn lớp; chỉ giáo viên có thể được gán lớp mới khi tạo.');
      }
      const signInEmail = loginCode ? loginCode.toLowerCase() + '@' + DOMAIN : email;
      const created = await service.auth.admin.createUser({ email: signInEmail, password: pwd, email_confirm: true });
      if (created.error || !created.data.user) {
        if (created.error?.code === 'email_exists' || created.error?.code === 'user_already_exists') {
          throw new Rejection(409, 'Mã đăng nhập hoặc email này đã tồn tại. Không tạo trùng và không ghi đè mật khẩu.');
        }
        throw new Rejection(422, 'Không tạo được tài khoản. Kiểm tra tên đăng nhập và quy định mật khẩu.');
      }
      const userId = created.data.user.id;
      const attached = activation ? await service.rpc('ntb_activation_attach', {
        p_user_id:userId, p_full_name:fullName, p_login_code:loginCode, p_class_id:classId, p_hash:hash,
      }) : await service.rpc('ntb_admin_attach', {
        p_user_id: userId, p_full_name: fullName, p_login_code: loginCode || null, p_email: email || null,
        p_role: role, p_class_id: classId, p_class_name: className,
      });
      if (attached.error) {
        // Compensate only when database confirms application account was NOT attached.
        // If the transport failed after commit, do not delete a real attached account.
        const target = await service.rpc('ntb_admin_target', { p_user_id: userId });
        if (!target.error && target.data === false) {
          const removal = await service.auth.admin.deleteUser(userId);
          if (!removal.error) throw new Rejection(409, 'Không gán được lớp hoặc mã đăng nhập đã dùng. Không có tài khoản mới.');
        }
        if (target.error || target.data !== true) {
          throw new Rejection(503, 'Chưa xác minh được tài khoản mới. Kiểm tra danh sách trước khi thử lại.');
        }
      }
      const audited = await audit(userId, 'create');
      return reply(200, { ok: true, userId, ...(activationCode ? {activationCode} : {}), ...(audited ? {} : { warning: 'Đã tạo tài khoản; chưa ghi được nhật ký.' }) });
    }
    if (action === 'lock' || action === 'reset') {
      const userId = textUuid(b.userId, 'Mã tài khoản không hợp lệ.');
      if (userId === actorId) throw new Rejection(403, 'Không sử dụng thao tác này với tài khoản chủ.');
      const target = await service.rpc('ntb_admin_target', { p_user_id: userId });
      if (target.error) throw new Rejection(503, 'Không xác minh được tài khoản đích.');
      if (target.data !== true) throw new Rejection(404, 'Không tìm thấy tài khoản giáo viên hoặc học sinh được quản lý.');
      if (action === 'lock' && typeof b.locked !== 'boolean') throw new Rejection(400, 'Trạng thái khóa không hợp lệ.');
      if (action === 'reset') {
        const pending = await service.rpc('ntb_activation_pending', {p_user_id:userId});
        if (pending.error) throw new Rejection(503,'Chưa xác minh được trạng thái kích hoạt.');
        if (pending.data === true) {
          const activationCode = randomHex();
          const r = await service.rpc('ntb_activation_reissue',{p_user_id:userId,p_hash:await digest(activationCode)});
          if (r.error || r.data !== true) throw new Rejection(409,'Học sinh đang kích hoạt. Hãy đợi tối đa 10 phút rồi thử lại.');
          const audited = await audit(userId,'reset');
          return reply(200,{ok:true,activationCode,...(audited ? {} : { warning:'Đã cấp lại mã; chưa ghi được nhật ký.' })});
        }
      }
      const update = action === 'lock'
        ? { ban_duration: b.locked ? '876000h' : 'none' }
        : { password: password(b.password) };
      const mutation = await service.auth.admin.updateUserById(userId, update);
      if (mutation.error) throw new Rejection(422, 'Chưa cập nhật được tài khoản. Kiểm tra rồi thử lại.');
      const audited = await audit(userId, action === 'lock' ? (b.locked ? 'lock' : 'unlock') : 'reset');
      return reply(200, { ok: true, ...(audited ? {} : { warning: 'Đã cập nhật tài khoản; chưa ghi được nhật ký.' }) });
    }
    throw new Rejection(400, 'Tác vụ không hợp lệ.');
  } catch (error) {
    return error instanceof Rejection
      ? reply(error.status, { ok: false, message: error.message })
      : reply(503, { ok: false, message: 'Khu quản trị chưa phản hồi. Kiểm tra danh sách trước khi thử lại.' });
  }
});
