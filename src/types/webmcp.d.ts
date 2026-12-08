import "react";

/**
 * Os atributos do WebMCP declarativo, que transformam um `<form>` em ferramenta
 * para agentes (https://github.com/webmachinelearning/webmcp, declarative API).
 * O React repassa atributo desconhecido ao HTML; falta só o TypeScript saber dele.
 */
/* eslint-disable @typescript-eslint/no-unused-vars -- a fusão com a interface do React exige o mesmo parâmetro <T> */
declare module "react" {
  interface FormHTMLAttributes<T> {
    toolname?: string;
    tooldescription?: string;
  }

  interface InputHTMLAttributes<T> {
    toolparamdescription?: string;
  }
}
