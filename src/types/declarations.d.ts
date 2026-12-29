// Type declarations for modules not yet in node_modules
// NOTE: Do NOT redeclare 'react', 'next/link', 'next/image', 'next/navigation' here
// because @types/react and @types/react-dom already provide those definitions.
// Redeclaring them would override @types/react and cause ts(7026).

declare module 'next/server' {
  export class NextResponse {
    static json(body: any, init?: { status?: number; headers?: any }): any;
    static redirect(url: any): any;
    static next(): any;
  }
  export interface NextRequest {
    nextUrl: {
      pathname: string;
      searchParams: URLSearchParams;
    };
    cookies: {
      get(name: string): { value?: string } | undefined;
    };
    url: string;
  }
}

declare module 'mongoose' {
  export interface Document {
    _id: any;
    createdAt?: any;
    updatedAt?: any;
    save(): Promise<any>;
  }

  export class Schema<T = any> {
    constructor(definition?: any, options?: any);
  }

  export interface Model<T> {
    find(query?: any): any;
    findOne(query?: any): any;
    findById(id: any): any;
    create(doc: any): Promise<any>;
    insertMany(docs: any[]): Promise<any>;
    findOneAndUpdate(query: any, update: any, options?: any): Promise<any>;
    findByIdAndUpdate(id: any, update: any, options?: any): Promise<any>;
    countDocuments(query?: any): Promise<number>;
  }

  export const models: Record<string, any>;
  export function model<T>(name: string, schema?: any): Model<T>;
  export function connect(uri: string, options?: any): Promise<any>;

  export namespace Types {
    export class ObjectId {
      toString(): string;
    }
  }

  const mongoose: {
    Schema: typeof Schema;
    models: typeof models;
    model: typeof model;
    connect: typeof connect;
    Types: typeof Types;
  };

  export default mongoose;
}

declare global {
  namespace JSX {
    interface Element {}
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}
