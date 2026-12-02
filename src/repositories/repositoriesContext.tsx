import * as React from "react";
import { useAuth } from "../auth/authContext";
import { GraphRest } from "../graph/GraphRest";
import type { TicketsRepository } from "./TicketsRepository/TicketRepository";
import { SupabaseTicketRepository } from "./TicketsRepository/TicketsFromSupabase";
import type { UsuariosSPRepository } from "./UsuariosRepository/UsuariosSPRepository";
import { UsuariosSPFromSharepoint } from "./UsuariosRepository/UsuariosFromSharepoint";
import type { AttachmentRepository } from "./AttachmentsRepostory/AttachmentRepository";
import { AttachmentFromSupabase } from "./AttachmentsRepostory/AttachmentFromSupabase";
import type { LogRepository } from "./LogRepository/LogRespository";
import { LogFromSupabase } from "./LogRepository/LogFromSupabase";
import type { ANSRepository } from "./AnsRepository/AnsRepository";
import { SharepointANS } from "./AnsRepository/SharepointANS";
import type { MessagesRepository } from "./ParticipantsRepository/MessagesRepository";
import { SupabaseMessageRepository } from "./ParticipantsRepository/SupabaseMessageRepository";
import type { ActivosTIRepository } from "./ActivosTIRepository/ActivosTIRepository";
import { SupabaseActivosTIRepository } from "./ActivosTIRepository/ActivosTIFromSupabase";
import type { MovimientosTIRepository } from "./MovimientoTIRepository/MovimientosTIRepository";
import type { ActivoTicketRepository } from "./ActivoTicketRepository/ActivoTicketRepository";
import { SupabaseActivoTicketRepository } from "./ActivoTicketRepository/ActivoTicketFromSupabase";
import { SupabaseMovimientosTIRepository } from "./MovimientoTIRepository/MovimientoTIFromSupabase";
type RepositorySource = "supabase" | "sharepoint";

export type AppRepositories = {
  tickets: TicketsRepository | null;
  usuarios: UsuariosSPRepository | null;
  attachments: AttachmentRepository | null;
  logs: LogRepository | null;
  ans: ANSRepository;
  messages: MessagesRepository;
  activosTI: ActivosTIRepository | null;
  movimientosTI: MovimientosTIRepository | null;
  activotickets: ActivoTicketRepository | null;
};

type RepositoriesProviderProps = {
  children: React.ReactNode;
  sources?: Partial<{
    tickets: RepositorySource;
    usuarios: RepositorySource;
    attachments: RepositorySource;
    logs: RepositorySource;
  }>;
};

const RepositoriesContext = React.createContext<AppRepositories | null>(null);

export const RepositoriesProvider: React.FC<RepositoriesProviderProps> = ({
  children,
  sources,
}) => {
  const { getToken } = useAuth();

  const graph = React.useMemo(() => new GraphRest(getToken), [getToken]);

  const repositories = React.useMemo<AppRepositories>(() => {
    const attachmentsSource = sources?.attachments ?? "supabase";
    const ticketsSource = sources?.tickets ?? "supabase";
    const usuariosSource = sources?.usuarios ?? "sharepoint";
    const logsSource = sources?.logs ?? "supabase";

    return {
      tickets:
        ticketsSource === "supabase" ? new SupabaseTicketRepository() : null,
      usuarios:
        usuariosSource === "sharepoint"
          ? new UsuariosSPFromSharepoint(graph)
          : null,
      attachments:
        attachmentsSource === "supabase" ? new AttachmentFromSupabase() : null,
      logs: logsSource === "supabase" ? new LogFromSupabase() : null,
      ans: new SharepointANS(graph),
      messages: new SupabaseMessageRepository(),
      activosTI: new SupabaseActivosTIRepository(),
      movimientosTI: new SupabaseMovimientosTIRepository(),
      activotickets: new SupabaseActivoTicketRepository(),
    };
  }, [graph, sources?.tickets, sources?.usuarios]);

  return (
    <RepositoriesContext.Provider value={repositories}>
      {children}
    </RepositoriesContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useRepositories(): AppRepositories {
  const ctx = React.useContext(RepositoriesContext);

  if (!ctx) {
    throw new Error(
      "useRepositories must be used within <RepositoriesProvider>",
    );
  }

  return ctx;
}
