export type GraphRecipient = {
  emailAddress: {
    address: string;
  };
};

type graphAttachments = {
  "@odata.type": "#microsoft.graph.fileAttachment";
  name: string;
  contentType?: string;
  contentBytes?: string;
}

export type GraphSendMailPayload = {
  message: {
    subject: string;
    body: {
      contentType: "Text" | "HTML";
      content: string;
    };
    toRecipients: GraphRecipient[];
    ccRecipients?: GraphRecipient[];
    attachments?: graphAttachments[];
  };
  saveToSentItems?: boolean;
};

// Error tipado de Graph: expone `status` y, cuando la respuesta lo trae,
// el `error.code` de Graph, en vez de obligar a los consumidores a
// parsear esa información desde el texto de `message`.
export class GraphError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "GraphError";
    this.status = status;
    this.code = code;
  }
}

export class GraphRest {
  private getToken: () => Promise<string>;
  private base = 'https://graph.microsoft.com/v1.0';

  

  constructor(getToken: () => Promise<string>, baseUrl?: string) {
    this.getToken = getToken;
    if (baseUrl) this.base = baseUrl;
  }

  // Core: hace la llamada y parsea respuesta de forma segura (maneja 204/no content)
  private async call<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    body?: any,
    init?: RequestInit
  ): Promise<T> {
    const token = await this.getToken();
    const hasBody = body !== undefined && body !== null;

    const res = await fetch(this.base + path, {
      method,
      ...init, // ✅ primero
      headers: {
        Authorization: `Bearer ${token}`,
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
        Prefer: 'HonorNonIndexedQueriesWarningMayFailRandomly',
        ...(init?.headers || {}), // ✅ se mezcla sin borrar Authorization
      },
      body: hasBody ? JSON.stringify(body) : undefined, // ✅ tu control de body manda
    });

    if (!res.ok) {
      let detail = '';
      let code: string | undefined;
      try {
        const txt = await res.text();
        if (txt) {
          try {
            const j = JSON.parse(txt);
            detail = j?.error?.message || j?.message || txt;
            code = j?.error?.code;
          } catch {
            detail = txt;
          }
        }
      } catch { /* ignorado intencionalmente */ }
      throw new GraphError(
        res.status,
        `${method} ${path} → ${res.status} ${res.statusText}${detail ? `: ${detail}` : ''}`,
        code
      );
    }

    if (res.status === 204) return undefined as unknown as T;

    const ct = res.headers.get('content-type') || '';
    const txt = await res.text();
    if (!txt) return undefined as unknown as T;

    if (ct.includes('application/json')) return JSON.parse(txt) as T;
    return txt as unknown as T;
  }

  async getBlob(path: string) {
      const token = await this.getToken(); // mismo token que ya te sirve
      const res = await fetch(`https://graph.microsoft.com/v1.0${path}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error(`Graph ${res.status}`);
    return await res.blob();
  }

  async getWithHeaders(path: string, extraHeaders: Record<string, string>): Promise<any> {
    const token = await this.getToken(); // o como lo llames tú

    const res = await fetch(`https://graph.microsoft.com/v1.0${path}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...extraHeaders,
      },
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`${path} → ${res.status}: ${txt}`);
    }

    // algunos endpoints devuelven 204 sin body
    if (res.status === 204) return null;

    return res.json();
  }

  // Helpers públicos
  get<T = any>(path: string, init?: RequestInit) {
    return this.call<T>('GET', path, undefined, init);
  }

  post<T = any>(path: string, body: any, init?: RequestInit) {
    return this.call<T>('POST', path, body, init);
  }

  patch<T = any>(path: string, body: any, init?: RequestInit) {
    // PATCH a /fields suele devolver 204; este call ya lo maneja
    return this.call<T>('PATCH', path, body, init);
  }

  delete(path: string, init?: RequestInit) {
    // DELETE típicamente devuelve 204 No Content
    return this.call<void>('DELETE', path, undefined, init);
  }

  async getAbsolute<T = any>(url: string, init?: RequestInit): Promise<T> {
    const token = await this.getToken();

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Prefer: 'HonorNonIndexedQueriesWarningMayFailRandomly',
        ...(init?.headers || {}),
      },
      ...init,
    });

    if (!res.ok) {
      let detail = '';
      try {
        const txt = await res.text();
        if (txt) {
          try { detail = JSON.parse(txt)?.error?.message ?? JSON.parse(txt)?.message ?? txt; }
          catch { detail = txt; }
        }
      } catch { /* ignorado intencionalmente */ }
      throw new Error(`GET (absolute) ${url} → ${res.status} ${res.statusText}${detail ? `: ${detail}` : ''}`);
    }

    if (res.status === 204) return undefined as unknown as T;

    const ct = res.headers.get('content-type') ?? '';
    const txt = await res.text();
    if (!txt) return undefined as unknown as T;
    return ct.includes('application/json') ? JSON.parse(txt) as T : (txt as unknown as T);
  }
}
