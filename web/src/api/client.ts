declare global {
  interface Window {
    __ROUTE_PREFIX__: string | null;
  }
}

function getApiBase(): string {
  const prefix = window.__ROUTE_PREFIX__ || '';
  return `${prefix}/api/v1`;
}

let apiBase: string | null = null;

function getApiBaseCached(): string {
  if (!apiBase) {
    apiBase = getApiBase();
  }
  return apiBase;
}

export interface FileItem {
  name: string;
  type: 'file' | 'directory';
  size: number;
  modifiedAt: string;
  isMarkdown: boolean;
  isText: boolean;
}

export interface SiteConfig {
  title: string;
  prefix: string;
}

export async function getConfig(): Promise<SiteConfig> {
  const res = await fetch(`${getApiBaseCached()}/config`);
  if (!res.ok) throw new Error(`Failed to get config: ${res.statusText}`);
  return res.json();
}

export async function listFiles(path: string = '/'): Promise<FileItem[]> {
  const res = await fetch(`${getApiBaseCached()}/files?path=${encodeURIComponent(path)}`);
  if (!res.ok) throw new Error(`Failed to list files: ${res.statusText}`);
  const data = await res.json();
  return data.data || [];
}

export async function uploadFiles(path: string, files: File[]): Promise<void> {
  const formData = new FormData();
  files.forEach(file => formData.append('file', file));

  const res = await fetch(`${getApiBaseCached()}/upload?path=${encodeURIComponent(path)}`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`);
}

export function getDownloadUrl(path: string): string {
  return `${getApiBaseCached()}/download?path=${encodeURIComponent(path)}`;
}

export async function deleteFile(path: string): Promise<void> {
  const res = await fetch(`${getApiBaseCached()}/files?path=${encodeURIComponent(path)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(`Delete failed: ${res.statusText}`);
}

export async function getMarkdown(path: string): Promise<string> {
  const res = await fetch(`${getApiBaseCached()}/markdown?path=${encodeURIComponent(path)}`);
  if (!res.ok) throw new Error(`Failed to get markdown: ${res.statusText}`);
  return res.text();
}

export async function getFileContent(path: string): Promise<string> {
  const res = await fetch(`${getApiBaseCached()}/markdown?path=${encodeURIComponent(path)}`);
  if (!res.ok) throw new Error(`Failed to get file content: ${res.statusText}`);
  return res.text();
}
