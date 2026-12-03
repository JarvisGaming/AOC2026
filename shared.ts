import fs from "node:fs";

/**
 * @param filePath The path of the file to be read.
 * @returns The input text file as an array, broken by newlines.
 */
export default function readFile(filePath: string){
	return fs.readFileSync(filePath, "utf8").split("\r\n");
}

// I thought I needed this for day 2 (I did not)
class TwoWayMap<A extends string | number | symbol, B extends string | number | symbol> {
	map1: Record<A, B> = {} as Record<A, B>;
	map2: Record<B, A> = {} as Record<B, A>;

	add(a: A, b: B){
		this.map1[a] = b;
		this.map2[b] = a;
	}

	get(a: A): B;
	get(b: B): A;
	get(key: A | B): A | B {
		if (key in this.map1) return this.map1[key as A];
		else if (key in this.map2) return this.map2[key as B];
		else throw new Error("Key not found in TwoWayMap");
	}
}