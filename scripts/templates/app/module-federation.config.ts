import { createModuleFederationConfig } from '@module-federation/modern-js-v3';
import { getSharedModules } from '@mf-project/federation-config';

export default createModuleFederationConfig({
  name: '__SERVICE_NAME__',
  dts: false,
  exposes: {
    './__COMPONENT_NAME__': './src/bootstrap.tsx',
  },
  shared: getSharedModules(),
});
