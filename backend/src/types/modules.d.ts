declare module "nodemailer" {
  export interface SendMailOptions {
    from?: string;
    to?: string | string[];
    subject?: string;
    html?: string;
    text?: string;
  }

  export interface Transporter {
    sendMail(options: SendMailOptions): Promise<any>;
  }

  export interface SMTPTransport {
    auth: {
      user: string;
      pass: string;
    };
    service?: string;
  }

  export function createTransport(config: SMTPTransport | any): Transporter;
}

declare module "node-cron" {
  export function schedule(
    expression: string,
    func: () => void | Promise<void>
  ): any;
}
