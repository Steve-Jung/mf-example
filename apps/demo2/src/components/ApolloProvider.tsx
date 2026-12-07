import { ApolloProvider as BaseApolloProvider } from '@apollo/client';
import { getApolloClient } from '@/utils/apolloClient';

const ApolloProvider = ({ children }: { children: React.ReactNode }) => {
  const client = getApolloClient();
  return <BaseApolloProvider client={client}>{children}</BaseApolloProvider>;
};

export default ApolloProvider;
