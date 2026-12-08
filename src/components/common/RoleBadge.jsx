// Role Badge Component
// Color-coded badge displaying user role
import { ROLE_CONFIG } from '../../utils/constants';

const RoleBadge = ({ role, showDot = true }) => {
  const config = ROLE_CONFIG[role];

  if (!config) return null;

  return (
    <span className={`role-badge ${config.badgeClass}`}>
      {showDot && <span className="role-badge-dot" />}
      {config.label}
    </span>
  );
};

export default RoleBadge;
