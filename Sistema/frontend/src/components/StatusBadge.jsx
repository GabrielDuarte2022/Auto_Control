import { classeStatus } from '../utils/format.js';

export default function StatusBadge({ status }) {
  return <span className={`badge ${classeStatus(status)}`}>{status}</span>;
}
