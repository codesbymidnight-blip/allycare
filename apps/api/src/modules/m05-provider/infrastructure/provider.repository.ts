import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  labLocations,
  partnerLabs,
  providerCredentials,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { desc, eq } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";

@Injectable()
export class ProviderRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async listLabs(actor: SessionActor) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      (tx) => tx.select().from(partnerLabs).orderBy(desc(partnerLabs.createdAtUtc)).limit(100)
    );
  }

  async findLabWithCredentials(actor: SessionActor, partnerLabId: string) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [lab] = await tx
          .select()
          .from(partnerLabs)
          .where(eq(partnerLabs.id, partnerLabId))
          .limit(1);
        if (!lab) return null;
        const creds = await tx
          .select({
            id: providerCredentials.id,
            credentialType: providerCredentials.credentialType,
            licenceNumber: providerCredentials.licenceNumber,
            verificationStatus: providerCredentials.verificationStatus,
            expiresAtUtc: providerCredentials.expiresAtUtc
          })
          .from(providerCredentials)
          .where(eq(providerCredentials.partnerLabId, partnerLabId));
        return { lab, credentials: creds };
      }
    );
  }

  async createLab(
    actor: SessionActor,
    params: {
      readonly code: string;
      readonly legalName: string;
      readonly displayName: string;
      readonly supportsPrimary: boolean;
      readonly supportsConfirmatory: boolean;
    }
  ) {
    const id = generateUuidV7();
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [created] = await tx
          .insert(partnerLabs)
          .values({
            id,
            code: params.code,
            legalName: params.legalName,
            displayName: params.displayName,
            status: "onboarding",
            supportsPrimary: params.supportsPrimary,
            supportsConfirmatory: params.supportsConfirmatory,
            isSynthetic: true
          })
          .returning();
        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId: null,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "PARTNER_LAB_CREATED",
          resourceType: "partner_lab",
          resourceId: id,
          newState: "onboarding",
          correlationId: getCorrelationId(),
          metadataJson: { code: params.code }
        });
        return created;
      }
    );
  }

  async updateLabStatus(actor: SessionActor, labId: string, status: "active" | "suspended" | "offboarded") {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [existing] = await tx.select().from(partnerLabs).where(eq(partnerLabs.id, labId)).limit(1);
        if (!existing) return null;
        const [updated] = await tx
          .update(partnerLabs)
          .set({ status, version: existing.version + 1, updatedAtUtc: new Date() })
          .where(eq(partnerLabs.id, labId))
          .returning();
        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId: null,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "PARTNER_LAB_STATUS_UPDATED",
          resourceType: "partner_lab",
          resourceId: labId,
          priorState: existing.status,
          newState: status,
          correlationId: getCorrelationId(),
          metadataJson: {}
        });
        return updated ?? null;
      }
    );
  }

  async createLocation(
    actor: SessionActor,
    partnerLabId: string,
    params: { readonly code: string; readonly name: string; readonly addressLine: string; readonly stateCode: string }
  ) {
    const id = generateUuidV7();
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [created] = await tx
          .insert(labLocations)
          .values({
            id,
            partnerLabId,
            code: params.code,
            name: params.name,
            addressLine: params.addressLine,
            stateCode: params.stateCode,
            status: "active"
          })
          .returning();
        return created;
      }
    );
  }

  async submitCredential(
    actor: SessionActor,
    params: {
      readonly partnerLabId: string;
      readonly credentialType: string;
      readonly licenceNumber: string;
      readonly expiresAtUtc: Date;
      readonly evidenceStorageKey?: string | null | undefined;
    }
  ) {
    const id = generateUuidV7();
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [created] = await tx
          .insert(providerCredentials)
          .values({
            id,
            partnerLabId: params.partnerLabId,
            credentialType: params.credentialType,
            licenceNumber: params.licenceNumber,
            expiresAtUtc: params.expiresAtUtc,
            evidenceStorageKey: params.evidenceStorageKey ?? null,
            verificationStatus: "pending",
            submittedByUserId: actor.userId
          })
          .returning();
        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId: null,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "CREDENTIAL_SUBMITTED",
          resourceType: "provider_credential",
          resourceId: id,
          newState: "pending",
          correlationId: getCorrelationId(),
          metadataJson: { credentialType: params.credentialType, partnerLabId: params.partnerLabId }
        });
        return created;
      }
    );
  }

  async findCredentialById(actor: SessionActor, credentialId: string) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(providerCredentials)
          .where(eq(providerCredentials.id, credentialId))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async verifyCredential(
    actor: SessionActor,
    credentialId: string,
    decision: "verified" | "rejected",
    rejectionReason?: string | null | undefined
  ) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [updated] = await tx
          .update(providerCredentials)
          .set({
            verificationStatus: decision,
            verifiedByUserId: actor.userId,
            verifiedAtUtc: new Date(),
            rejectionReason: decision === "rejected" ? (rejectionReason ?? null) : null,
            updatedAtUtc: new Date()
          })
          .where(eq(providerCredentials.id, credentialId))
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId: null,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: decision === "verified" ? "CREDENTIAL_VERIFIED" : "CREDENTIAL_REJECTED",
          resourceType: "provider_credential",
          resourceId: credentialId,
          newState: decision,
          correlationId: getCorrelationId(),
          metadataJson: {}
        });
        return updated ?? null;
      }
    );
  }
}
