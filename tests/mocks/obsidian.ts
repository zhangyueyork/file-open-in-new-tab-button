export interface DomElementInfo {
	cls?: string | string[];
	attr?: Record<string, string | number | boolean>;
}

export class TFile {
	path: string;
	extension: string;

	constructor(path: string) {
		this.path = path;
		this.extension = path.split('.').pop() ?? '';
	}
}

export class FileSystemAdapter {
	constructor(private readonly basePath = '') {}

	getFullPath(path: string): string {
		return `${this.basePath}/${path}`;
	}
}

export class Notice {
	static messages: string[] = [];

	constructor(message: string) {
		Notice.messages.push(message);
	}
}

export function normalizePath(path: string): string {
	return path.replaceAll('\\\\', '/').replace(/^\/+/, '');
}

export function setIcon(element: HTMLElement, icon: string): void {
	element.dataset.icon = icon;
}

