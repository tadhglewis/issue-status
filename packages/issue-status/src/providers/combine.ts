import type {
  ComponentType,
  IncidentType,
  Provider,
  Runtime,
  StatusData,
} from "../api/types";
import { defineProvider } from "./define";

type Status = ComponentType["status"];

const SEVERITY: Status[] = [
  "operational",
  "unknown",
  "degradedPerformance",
  "partialOutage",
  "majorOutage",
];

const worst = (statuses: Status[]): Status =>
  statuses.reduce<Status>(
    (a, b) => (SEVERITY.indexOf(b) > SEVERITY.indexOf(a) ? b : a),
    "operational",
  );

/** Puts a source's components under one parent. Nested children become `Parent > Child`. */
const group = (name: string, components: ComponentType[]): ComponentType => {
  const children = components.flatMap(({ children = [], ...component }) => [
    component,
    ...children.map((child) => ({
      ...child,
      name: `${component.name} > ${child.name}`,
    })),
  ]);

  return {
    id: name,
    name,
    status: children.length
      ? worst(children.map(({ status }) => status))
      : "unknown",
    children,
  };
};

const prefixIds = (prefix: string, data: StatusData): StatusData => ({
  components: data.components.map((component) => ({
    ...component,
    id: `${prefix}:${component.id}`,
    children: component.children?.map((child) => ({
      ...child,
      id: `${prefix}:${child.id}`,
    })),
  })),
  incidents: data.incidents.map((incident) => ({
    ...incident,
    id: `${prefix}:${incident.id}`,
  })),
});

const newestFirst = (a: IncidentType, b: IncidentType) =>
  b.createdAt.localeCompare(a.createdAt);

/**
 * Shows data from several providers on one page.
 *
 * Pass an array to merge everything into one list, or an object to group each
 * provider's components under a parent named by its key.
 *
 * If any provider fails, the whole load fails, so the page never shows a
 * partial picture as if it were complete.
 *
 * @example
 * combine([github({ owner, repo: "api" }), github({ owner, repo: "web" })]);
 *
 * combine({
 *   API: github({ owner, repo: "api" }),
 *   Website: gitlab({ projectId: "123" }),
 * });
 */
export const combine = defineProvider(
  (providers: Provider[] | Record<string, Provider>) => {
    const grouped = !Array.isArray(providers);
    const sources = Object.entries(providers);

    const runtimes = (["node", "browser"] as Runtime[]).filter((runtime) =>
      sources.every(([, p]) =>
        (p.runtimes ?? ["node", "browser"]).includes(runtime),
      ),
    );

    if (!runtimes.length) {
      throw new Error(
        "[issue-status] combine() needs providers that can run in the same place, but some only run at build time and others only in the browser.",
      );
    }

    const cacheTimes = sources
      .map(([, p]) => p.cacheTime)
      .filter((time) => time !== undefined);

    return {
      runtimes,
      cacheTime: cacheTimes.length ? Math.min(...cacheTimes) : undefined,
      load: async (context) => {
        const results = await Promise.all(
          sources.map(async ([key, provider]) =>
            prefixIds(key, await provider.load(context)),
          ),
        );

        return {
          components: grouped
            ? results.map((data, i) => group(sources[i][0], data.components))
            : results.flatMap((data) => data.components),
          incidents: results
            .flatMap((data) => data.incidents)
            .sort(newestFirst),
        };
      },
    };
  },
);
