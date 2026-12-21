type Entry = [path: string, content: string];
export declare function seal(items: Entry[], key: string): Buffer<ArrayBuffer>;
export declare function openCopy(bytes: Buffer, key: string): Entry[];
export declare function restore(target: string, bytes: Buffer, key: string): void;
export {};
