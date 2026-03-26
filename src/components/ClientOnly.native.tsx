import React from 'react';
import { View } from 'react-native';

// On native, ClientOnly simply renders children immediately
export const ClientOnly = ({ children }: { children: React.ReactNode }) => {
  return <View>{children}</View>;
};
