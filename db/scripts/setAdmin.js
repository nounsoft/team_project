// 관리자 지정 (db/schema.md 2-1절: users.role은 이 스크립트로만 바꾼다)
//   npm run set-admin -- --email admin@example.com [--revoke] [--dry-run] [--prod]
// 그 이메일 계정 하나만 바꾼다. 계정은 먼저 화면에서 회원가입해 둔다.
import { getDb, has, isDryRun, option, run } from './lib/connect.js';

run(async () => {
  const email = option('--email')?.trim().toLowerCase();
  if (!email) throw new Error('--email <관리자로 지정할 이메일>을 주세요.');
  const role = has('--revoke') ? 'user' : 'admin';

  const { client, db } = await getDb();
  try {
    const user = await db.collection('users').findOne({ email }, { projection: { role: 1 } });
    if (!user) throw new Error(`${email} 계정이 없습니다. 먼저 회원가입하세요.`);
    console.log(`${email}: ${user.role ?? 'user'} → ${role}`);
    if (isDryRun) return console.log('--dry-run이라 바꾸지 않았습니다.');
    await db
      .collection('users')
      .updateOne({ _id: user._id }, { $set: { role, updatedAt: new Date() } });
    console.log('변경 완료. 그 계정은 다시 로그인하면 관리자 메뉴가 보입니다.');
  } finally {
    await client.close();
  }
});
