import { useParams } from 'react-router-dom';
import { PelantikanWorkspace } from '../features/pelantikan';

export default function PelantikanAgendaPage() {
  const { agendaId } = useParams<{ agendaId: string }>();
  return <PelantikanWorkspace agendaId={agendaId} />;
}
