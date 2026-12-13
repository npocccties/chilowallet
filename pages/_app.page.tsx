import "../styles/globals.css";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { ChakraProvider } from "@chakra-ui/react";
import { Provider } from "jotai";


import { AxiosErrorHandling } from "@/components/page/error/AxiosErrorHandling";
import { ProcessingScreen } from "@/components/ui/screen/ProcessingScreen";
import { theme } from "@/styles/chakraTheme";

import type { AppProps } from "next/app";

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <ChakraProvider theme={theme}>
      {/* 画面の状態（jotai）は、ここでアプリごとに持つ（サーバーでの描画どうしで共有しない） */}
      <Provider>
        <AxiosErrorHandling>
          <ProcessingScreen>
            <Component {...pageProps} />
          </ProcessingScreen>
        </AxiosErrorHandling>
      </Provider>
    </ChakraProvider>
  );
}

export default MyApp;
