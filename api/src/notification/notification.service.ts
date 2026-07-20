import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sgMail from '@sendgrid/mail';

export interface ClientNotificationPayload {
  clientEmail: string;
  clientName: string;
  interventionTitle: string;
  technicianName: string;
  scheduledAt: Date;
  address?: { street: string; city: string; postalCode: string } | null;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);
  private readonly fromEmail: string;
  private readonly enabled: boolean;

  constructor(private config: ConfigService) {
    const apiKey = this.config.get<string>('SENDGRID_API_KEY');
    this.fromEmail = this.config.get<string>('SENDGRID_FROM_EMAIL') ?? 'noreply@intervaneo.com';
    this.enabled = !!apiKey;
    if (apiKey) {
      sgMail.setApiKey(apiKey);
    }
  }

  async notifyOnRoute(payload: ClientNotificationPayload): Promise<void> {
    const subject = `Votre technicien est en route — ${payload.interventionTitle}`;
    const html = this.buildOnRouteEmail(payload);
    await this.send(payload.clientEmail, subject, html);
  }

  async notifyCompleted(payload: ClientNotificationPayload): Promise<void> {
    const subject = `Intervention terminée — ${payload.interventionTitle}`;
    const html = this.buildCompletedEmail(payload);
    await this.send(payload.clientEmail, subject, html);
  }

  async notifyCancelled(payload: ClientNotificationPayload): Promise<void> {
    const subject = `Intervention annulée — ${payload.interventionTitle}`;
    const html = this.buildCancelledEmail(payload);
    await this.send(payload.clientEmail, subject, html);
  }

  private async send(to: string, subject: string, html: string): Promise<void> {
    if (!this.enabled) {
      this.logger.warn(`[Email skipped — no SENDGRID_API_KEY] To: ${to} | Subject: ${subject}`);
      return;
    }
    try {
      await sgMail.send({ to, from: this.fromEmail, subject, html });
      this.logger.log(`Email sent to ${to}: ${subject}`);
    } catch (err: unknown) {
      this.logger.error(`Failed to send email to ${to}`, err instanceof Error ? err.message : err);
    }
  }

  private buildOnRouteEmail(p: ClientNotificationPayload): string {
    const addr = p.address ? `${p.address.street}, ${p.address.postalCode} ${p.address.city}` : '';
    return `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#0D0F17">
        <div style="background:#FF5533;padding:28px 32px;border-radius:16px 16px 0 0">
          <h1 style="color:#fff;margin:0;font-size:22px">Votre technicien est en route 🚗</h1>
        </div>
        <div style="background:#F3EFE8;padding:28px 32px;border-radius:0 0 16px 16px">
          <p style="margin:0 0 16px">Bonjour <strong>${p.clientName}</strong>,</p>
          <p style="margin:0 0 16px">
            <strong>${p.technicianName}</strong> est en route pour votre intervention
            <strong>${p.interventionTitle}</strong>.
          </p>
          ${addr ? `<p style="margin:0 0 16px">📍 <strong>Adresse :</strong> ${addr}</p>` : ''}
          <p style="margin:0;color:#6B6864;font-size:13px">
            Une question ? Répondez directement à cet email.
          </p>
          <hr style="border:none;border-top:1px solid #E8E4DC;margin:24px 0"/>
          <p style="margin:0;color:#B0ACA4;font-size:11px">Intervaneo — gestion d'interventions terrain</p>
        </div>
      </div>
    `;
  }

  private buildCancelledEmail(p: ClientNotificationPayload): string {
    return `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#0D0F17">
        <div style="background:#9ca3af;padding:28px 32px;border-radius:16px 16px 0 0">
          <h1 style="color:#fff;margin:0;font-size:22px">Intervention annulée ❌</h1>
        </div>
        <div style="background:#F3EFE8;padding:28px 32px;border-radius:0 0 16px 16px">
          <p style="margin:0 0 16px">Bonjour <strong>${p.clientName}</strong>,</p>
          <p style="margin:0 0 16px">
            Nous vous informons que l'intervention <strong>${p.interventionTitle}</strong>
            prévue avec <strong>${p.technicianName}</strong> a été annulée.
          </p>
          <p style="margin:0;color:#6B6864;font-size:13px">
            Pour toute question, répondez directement à cet email.
          </p>
          <hr style="border:none;border-top:1px solid #E8E4DC;margin:24px 0"/>
          <p style="margin:0;color:#B0ACA4;font-size:11px">Intervaneo — gestion d'interventions terrain</p>
        </div>
      </div>
    `;
  }

  private buildCompletedEmail(p: ClientNotificationPayload): string {
    return `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#0D0F17">
        <div style="background:#22c55e;padding:28px 32px;border-radius:16px 16px 0 0">
          <h1 style="color:#fff;margin:0;font-size:22px">Intervention terminée ✅</h1>
        </div>
        <div style="background:#F3EFE8;padding:28px 32px;border-radius:0 0 16px 16px">
          <p style="margin:0 0 16px">Bonjour <strong>${p.clientName}</strong>,</p>
          <p style="margin:0 0 16px">
            L'intervention <strong>${p.interventionTitle}</strong> a été réalisée par
            <strong>${p.technicianName}</strong>. Tout est terminé !
          </p>
          <p style="margin:0;color:#6B6864;font-size:13px">
            Merci de votre confiance. N'hésitez pas à nous contacter si besoin.
          </p>
          <hr style="border:none;border-top:1px solid #E8E4DC;margin:24px 0"/>
          <p style="margin:0;color:#B0ACA4;font-size:11px">Intervaneo — gestion d'interventions terrain</p>
        </div>
      </div>
    `;
  }
}
