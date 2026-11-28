import { LitElement, html } from "lit";
import { property } from "lit/decorators.js";
import pjson from "../package.json";
import "./editor";

const DOMAINS_NO_INFO = ["camera", "configurator"];
const DOMAINS_NO_MORE_INFO = [
  "input_number",
  "input_select",
  "input_text",
  "number",
  "scene",
  "select",
];

class MoreInfoCard extends LitElement {
  @property() hass;
  @property() config;
  private _entryEntityId?: string;
  private _editMode = false;
  private _entry = undefined;

  updated() {
    const entityId = this.config?.entity;
    if (this.hass && entityId && entityId !== this._entryEntityId) {
      this._loadEntry(entityId);
    }
  }
  private async _loadEntry(entityId: string) {
    this._entryEntityId = entityId;
    this._entry = undefined;
    this._editMode = false;
    let entry = null;
    try {
      entry = await this.hass.callWS({
        type: "config/entity_registry/get",
        entity_id: entityId,
      });
    } catch (e) {
      // entità non presente nel registro (es. senza unique_id)
    }
    // ignora la risposta se nel frattempo l'entità è cambiata
    if (this._entryEntityId === entityId) {
      this._entry = entry;
    }
  }
  static getConfigElement() {
    return document.createElement("more-info-card-editor");
  }
  static getStubConfig(hass, entities, entitiesFill) {
    const ents = entitiesFill.filter((e) => {
      const domain = e.split(".")[0];
      return !(
        DOMAINS_NO_MORE_INFO.includes(domain) ||
        DOMAINS_NO_INFO.includes(domain)
      );
    });
    return {
      entity: ents[Math.floor(Math.random() * ents.length)] || "",
    };
  }

  setConfig(config) {
    this.config = config;
    const domain = this.config.entity.split(".")[0];
    (window as any).loadCardHelpers().then((helpers: any) => {
      helpers.importMoreInfoControl(domain);
    });
  }

  getCardSize() {
    return 5;
  }

  render() {
    if (
      !this.hass ||
      !this.hass.states ||
      !this.hass.states[this.config.entity]
    )
      return html`
        <ha-card
          .header="$this.config.title || Unknown Entity"
          style="--ha-card-background: var(--primary-color); filter: grayscale(1);"
        >
          <div class="card-content" style="color: var(--text-primary-color);">
            Unknown entity.
          </div>
        </ha-card>
      `;

    const stateObj = this.hass.states[this.config.entity];

    const domain = this.config.entity.split(".")[0];

    const name =
      stateObj.attributes.friendly_name === undefined
        ? stateObj.entity_id.split(".")[1].replace(/_/g, " ")
        : stateObj.attributes.friendly_name;

    return html`
      <ha-card .header=${this.config.title || name}>
        <div class="card-content">
          ${DOMAINS_NO_MORE_INFO.includes(domain)
        ? html` No More Info Available `
        : html`
                ${DOMAINS_NO_INFO.includes(domain)
            ? ""
            : html`
                      <state-card-content
                        .stateObj=${stateObj}
                        .hass=${this.hass}
                      ></state-card-content>
                    `}
             <more-info-content
                .hass=${this.hass}
                .stateObj=${stateObj}
                .entry=${this._entry}
                .editMode=${this._editMode}
                @entity-entry-updated=${(ev: CustomEvent) => (this._entry = ev.detail)}
                @toggle-edit-mode=${(ev: CustomEvent) => (this._editMode = ev.detail)}
              ></more-info-content>
              `}
        </div>
      </ha-card>
    `;
  }
}

customElements.define("more-info-card", MoreInfoCard);
console.info(
  `%cMORE-INFO-CARD ${pjson.version} IS INSTALLED`,
  "color: green; font-weight: bold",
  ""
);
