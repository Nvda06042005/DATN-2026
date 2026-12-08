/**
 * /portal – đăng nhập chung cho học sinh, giáo viên và quản trị trường. Máy còn giữ phiên thì vào thẳng tài khoản (03/12/2026);
 * địa chỉ ghi rõ ?role= thì chỉ xét phiên của vai trò đó, nên vẫn đăng nhập thêm được vai trò khác.
 */
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LoginScreen, PORTAL_TITLE, useDocumentTitle } from '@/components/auth';
import { LoginTone } from '@/components/login-layout';
import { SavedAccounts, useSavedAccounts } from '@/components/saved-accounts';
import { isSchoolRole, SCHOOL_ROLES, schoolRoleFromParam } from '@/lib/school-portal';
import { saveToken } from '@/lib/storage';
import { schoolSessionPath } from '@/lib/school-session';

export default function PortalRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string | string[]; notice?: string }>();
  useDocumentTitle(`${PORTAL_TITLE.app} – Đông A`);
  const [other, setOther] = useState(false);
  const saved = useSavedAccounts(isSchoolRole(params.role) ? [params.role] : SCHOOL_ROLES);
  if (!other && saved.kind !== 'none') return <LoginTone><SavedAccounts state={saved} onOther={() => setOther(true)} /></LoginTone>;
  return (
    <LoginScreen
      portal={schoolRoleFromParam(params.role)}
      notice={typeof params.notice === 'string' ? params.notice : undefined}
      onLogin={async (token, user) => {
        if (!isSchoolRole(user.role)) return;
        await saveToken(user.role, token);
        router.replace(await schoolSessionPath(token, user) as '/portal');
      }}
    />
  );
}
