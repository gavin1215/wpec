import { ReactNode } from 'react';

interface Props {
  title: string;
  children: ReactNode;
}

export default function SectionCard({ title, children }: Props) {
  return (
    <div className="dashboard-section">
      <h2 className="dashboard-section-header">{title}</h2>
      {children}
    </div>
  );
}
