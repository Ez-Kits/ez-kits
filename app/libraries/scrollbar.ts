import { DocStatus, Framework, State, type Library } from "./types";

export const scrollbarConfig: Library = {
	name: "Ez Scrollbar",
	description: "Headless UI Scrollbar component for React, Vue, and Solid",
	repository: "ez-kits/scrollbar",
	docStatus: DocStatus.Done,
	versions: [
		{
			name: "latest",
			state: State.Stable,
			isLatest: true,
			branch: "main",
		},
		{
			name: "2.x",
			state: State.Stable,
			branch: "main",
		},
	],
	frameworks: [Framework.React, Framework.Vue, Framework.Solid],
	state: State.Stable,
	socials: [
		{
			icon: "mdi-github",
			label: "GitHub",
			url: "https://github.com/ez-kits/scrollbar",
		},
	],
};
