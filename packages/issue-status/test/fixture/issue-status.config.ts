// No imports, so the fixture builds without resolving the package by name.
export default {
  name: `Acme <Status> & "Co"`,
  description: `Status for <Acme> & friends`,
  logo: "./assets/logo.svg",
  provider: {
    getComponents: () => [],
    getIncidents: () => [],
    getHistoricalIncidents: () => [],
  },
};
