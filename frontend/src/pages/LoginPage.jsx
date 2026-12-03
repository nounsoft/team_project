import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { AGE_GROUPS } from '../constants/codes.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTitle } from '../hooks/useTitle.js';

const input = 'min-h-11 w-full rounded-lg border border-gray-300 px-3';

// 바깥 사이트로 보내는 주소(//evil.com 등)는 막고 우리 화면 주소만 따른다
function safeRedirect(value) {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')
    ? value
    : '/';
}

// 입력 검증은 docs/api.md POST /api/auth/signup과 같은 기준(서버가 다시 검사한다)
function validate(mode, form) {
  const email = form.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 100) {
    return '이메일 형식을 확인해 주세요';
  }
  if (mode === 'login') return form.password ? '' : '비밀번호를 입력해 주세요';
  if (form.password.length < 8 || form.password.length > 64) return '비밀번호는 8~64자입니다';
  if (form.passwordConfirm !== form.password) return '비밀번호가 서로 다릅니다';
  const nickname = form.nickname.trim();
  if (nickname.length < 2 || nickname.length > 20) return '닉네임은 2~20자입니다';
  if (!form.ageGroup) return '연령대를 골라 주세요';
  if (!form.agreed) return '개인정보 수집·이용에 동의해 주세요';
  return '';
}

export default function LoginPage() {
  const { isLoggedIn, login, signup } = useAuth();
  useTitle('로그인·회원가입');
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    email: '',
    password: '',
    passwordConfirm: '', // 화면에서만 비교하고 서버로 보내지 않는다
    nickname: '',
    ageGroup: '',
    agreed: false,
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  // 로그인에 성공하면 isLoggedIn이 바뀌어 여기서 원래 페이지로 돌아간다
  if (isLoggedIn) return <Navigate to={redirect} replace />;

  const mismatch = form.passwordConfirm !== '' && form.passwordConfirm !== form.password;
  const set = (key) => (event) =>
    setForm({ ...form, [key]: key === 'agreed' ? event.target.checked : event.target.value });

  async function submit(event) {
    event.preventDefault();
    const problem = validate(mode, form);
    setError(problem);
    if (problem) return;
    setSending(true);
    try {
      if (mode === 'login') await login(form.email.trim(), form.password);
      else {
        await signup({
          email: form.email.trim(),
          password: form.password,
          nickname: form.nickname.trim(),
          ageGroup: form.ageGroup,
          agreed: form.agreed,
        });
      }
    } catch (e) {
      setError(errorMessage(e));
      setSending(false);
    }
  }

  const tab = (value, label) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      onClick={() => {
        setMode(value);
        setError('');
      }}
      className={`min-h-11 flex-1 border-b-2 ${mode === value ? 'border-primary font-semibold text-primary' : 'border-transparent text-gray-500'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <div role="tablist" className="flex">
        {tab('login', '로그인')}
        {tab('signup', '회원가입')}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="block space-y-1">
          <span className="text-sm">이메일</span>
          <input
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
            className={input}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm">비밀번호{mode === 'signup' && ' (8~64자)'}</span>
          <input
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={form.password}
            onChange={set('password')}
            className={input}
          />
        </label>
        {mode === 'signup' && (
          <>
            <label className="block space-y-1">
              <span className="text-sm">비밀번호 확인</span>
              <input
                type="password"
                autoComplete="new-password"
                value={form.passwordConfirm}
                onChange={set('passwordConfirm')}
                aria-invalid={mismatch}
                aria-describedby={mismatch ? 'password-confirm-hint' : undefined}
                className={input}
              />
              {mismatch && (
                <span id="password-confirm-hint" className="block text-sm text-red-600">
                  비밀번호가 서로 다릅니다
                </span>
              )}
            </label>
            <label className="block space-y-1">
              <span className="text-sm">닉네임 (2~20자, 추천 글에 보입니다)</span>
              <input value={form.nickname} onChange={set('nickname')} className={input} />
            </label>
            <label className="block space-y-1">
              <span className="text-sm">연령대 (추천 조건 기본값)</span>
              <select value={form.ageGroup} onChange={set('ageGroup')} className={input}>
                <option value="">고르세요</option>
                {Object.entries(AGE_GROUPS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div className="space-y-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
              <p>
                <b>수집 항목:</b> 이메일, 비밀번호(암호화해 저장), 닉네임, 연령대
              </p>
              <p>
                <b>이용 목적:</b> 로그인, 맞춤 여행지 추천, 여행 앨범 저장
              </p>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.agreed}
                  onChange={set('agreed')}
                  className="size-5"
                />
                개인정보 수집·이용에 동의합니다 (필수)
              </label>
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={sending}
          className="min-h-12 w-full rounded-lg bg-primary font-semibold text-white disabled:opacity-50"
        >
          {mode === 'login' ? '로그인' : '가입하기'}
        </button>
      </form>
    </div>
  );
}
