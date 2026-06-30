export type RemoveNeverField<T> = {
  [P in keyof T as T[P] extends never ? never : P]: T[P];
};

export type ArrayAsConstIndices<T extends readonly unknown[]> = Exclude<Partial<T>["length"], T["length"]>;

export type EnforceRequired<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

export type EnforcePartial<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type Children = React.PropsWithChildren;
