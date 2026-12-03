import readFile from "../../shared.ts";

type Pair = [id: string, count: number];

function solve(filePath: string, sortCmp: (a: Pair, b: Pair) => number){
	const ids = readFile(filePath);

	const counts: Record<string, number> = {};
	for (const id of ids){
		counts[id] = (counts[id] ?? 0) + 1;
	}

	const sortedCounts = Object.entries(counts).sort(sortCmp);

	return sortedCounts.slice(0, 3)
		.map(item => parseInt(item[0], 10))
		.reduce((a, b) => a * b);
}

function part1(filePath: string){
	const descSortComp = (a: Pair, b: Pair) => b[1] - a[1];
	return solve(filePath, descSortComp);
}

function part2(filePath: string){
	const ascSortComp = (a: Pair, b: Pair) => a[1] - b[1];
	return solve(filePath, ascSortComp);
}

console.log(`Part 1 (sample): ${part1("days/1/sample1.txt")}`);
console.log(`Part 1 (actual): ${part1("days/1/input.txt")}`);

console.log(`Part 2 (sample): ${part2("days/1/sample1.txt")}`);
console.log(`Part 2 (actual): ${part2("days/1/input.txt")}`);