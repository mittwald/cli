import type { HeadlessHints } from "../../../lib/headless/hints.js";
import type { MittwaldAPIV2 } from "@mittwald/api-client";
import { RenderBaseCommand } from "../../../lib/basecommands/RenderBaseCommand.js";
import {
  dnsZoneArgs,
  withDnsZoneId,
} from "../../../lib/resources/domain/dnszone/flags.js";
import React from "react";
import { assertStatus } from "@mittwald/api-client-commons";
import { usePromise } from "@mittwald/react-use-promise";
import { DnsZoneDetails } from "../../../rendering/react/components/DnsZone/DnsZoneDetails.js";
import { RenderJson } from "../../../rendering/react/json/RenderJson.js";

type DnsZone = MittwaldAPIV2.Components.Schemas.DnsZone;

export class Get extends RenderBaseCommand<typeof Get> {
  static headlessHints: HeadlessHints = {
    readOnly: true,
    destructive: false,
    idempotent: true,
    openWorld: false,
  };
  static description = "gets a specific zone";

  static flags = {
    ...RenderBaseCommand.buildFlags(),
  };

  static args = {
    ...dnsZoneArgs,
  };

  public async headlessResult(): Promise<DnsZone> {
    return this.getDnsZone();
  }

  protected render(): React.ReactNode {
    const dnsZone = usePromise(() => this.getDnsZone(), []);

    if (this.flags.output === "json") {
      return <RenderJson name="dnsZone" data={dnsZone} />;
    }

    return <DnsZoneDetails dnsZone={dnsZone} />;
  }

  protected async getDnsZone(): Promise<DnsZone> {
    const dnsZoneId = await withDnsZoneId(
      this.apiClient,
      Get,
      this.flags,
      this.args,
      this.config,
    );
    const response = await this.apiClient.domain.dnsGetDnsZone({
      dnsZoneId,
    });

    assertStatus(response, 200);

    return response.data;
  }
}
