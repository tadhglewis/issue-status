// No imports, so the fixture builds without resolving the package by name.
export default {
  name: `Acme <Status> & "Co"`,
  description: `Status for <Acme> & friends`,
  logo: "./assets/logo.svg",
  provider: {
    load: () => {
      // A side effect the minifier keeps: only static builds leave it out of the bundle.
      (globalThis as Record<string, unknown>).fixture =
        "server-only-provider-code";
      return {
        components: [{ id: "1", name: "Fixture API", status: "operational" }],
        incidents: [],
      };
    },
  },
};
