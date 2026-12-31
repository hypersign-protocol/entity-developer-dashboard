<template>
  <div>
    <loadIng :active.sync="isLoading" :can-cancel="false" :is-full-page="fullPage"></loadIng>
    <!-- Admins only manage the ID verification (KYC) service of their organization -->
    <!-- Rendered only once we know the user stays here, so nothing flashes before the onboarding redirect -->
    <section v-if="!aSuperAdminUser && landingResolved" class="admin-services">
      <header class="admin-services-header">
        <h4><i class="mdi mdi-shield-account-outline mr-2" aria-hidden="true"></i>ID Verification Service</h4>
        <p v-if="getAppsWithKYCServices.length > 0">Manage the ID verification service of your organization.</p>
      </header>
      <div v-if="!isLoading && adminServiceCta" class="admin-service-cta" role="status">
        <span class="admin-service-cta-icon" aria-hidden="true"><i :class="adminServiceCta.icon"></i></span>
        <div class="admin-service-cta-body">
          <h5>{{ adminServiceCta.title }}</h5>
          <p>{{ adminServiceCta.description }}</p>
        </div>
        <a v-if="adminServiceCta.href" class="admin-service-cta-button" :href="adminServiceCta.href">
          {{ adminServiceCta.actionLabel }}
        </a>
        <button v-else-if="adminServiceCta.action" type="button" class="admin-service-cta-button"
          @click="adminServiceCta.action">
          <i class="fa fa-plus mr-1" v-if="adminServiceCta.showPlus" aria-hidden="true"></i>{{ adminServiceCta.actionLabel }}
        </button>
      </div>
    </section>
    <div v-else>
      <v-row dense v-if="appList.length > 0">
        <v-col>
          <h4 style="float: left">
            <i class="fa fa-cogs mr-2" aria-hidden="true"></i>Your Services
          </h4>
          <b-dropdown v-if="canCreateAnyService" text="Create Service" variant="outline-dark" class="float-right unified-action-btn" menu-class="dropDownPopup">
            <b-dropdown-item v-if="canCreateService('SSI_API')" @click="openSlider('SSI_API')">
              SSI Service
            </b-dropdown-item>
            <b-dropdown-item v-if="canCreateService('CAVACH_API')" @click="openSlider('CAVACH_API')">
              KYC Service
            </b-dropdown-item>
            <b-dropdown-item v-if="canCreateService('QUEST')" @click="openSlider('QUEST')">
              Quest Service
            </b-dropdown-item>
          </b-dropdown>
        </v-col>
      </v-row>
      <v-row v-else>
        <v-col v-if="!isLoading">
          <empty-container
            title="No Services Yet"
            icon="mdi mdi-apps"
            description="Services help you manage your applications and APIs. Create your first service to get started."
          >
            <div>
              <b-dropdown split text="Create Service" variant="outline-dark" class="unified-action-btn"
                menu-class="dropDownPopup"
                style="margin-right:10px;"
              >
        <b-dropdown-item v-if="canCreateService('SSI_API')" @click="openSlider('SSI_API')">SSI Service</b-dropdown-item>
        <b-dropdown-item v-if="canCreateService('CAVACH_API')" @click="openSlider('CAVACH_API')">KYC Service</b-dropdown-item>
        <b-dropdown-item v-if="canCreateService('QUEST')" @click="openSlider('QUEST')">Quest Service</b-dropdown-item>
      </b-dropdown>
      <b-button v-if="hasOnboardingRecord === false" variant="outline-dark" class="unified-action-btn" @click="goToOnboarding">
        Seamless Onboarding
      </b-button>
    </div>
          </empty-container>
</v-col>
      </v-row>
    </div>

    <hf-pop-up id="entity-secret-confirmation-popup" Header="API Secret Key Confirmation">
      <div>
        <p style="color: #ff5400de">
          Warning: You are regenerating a new API Secret Key. The old key will
          no longer be valid.
        </p>
        <input type="text" class="form-control" id="appId" v-model="appIdToGenerateSecret"
          aria-describedby="selected App Id" placeholder="Enter Service Id" />
        <div class="text-center mt-3">
          <hf-buttons name="Continue" class="btn btn-primary text-center"
            @executeAction="reGenerateSecretKey"></hf-buttons>
        </div>
      </div>
    </hf-pop-up>

    <hf-pop-up id="domain-verificaiton-popup" Header="Verify Your Domain">
      <div class="border p-2">
        <div class="form-group">
          <tool-tip infoMessage="Your Domain Name"></tool-tip>
          <label for="orgDid"><strong>Domain (origin): </strong></label>
          <input type="text" class="form-control" id="orgDid" placeholder="hypersign.id" v-model="appModel.domain"
            aria-describedby="orgNameHelp" />
          <small>{{ domainFromOriginComputed }}</small>
        </div>

        <div class="form-group" v-if="appModel.domain && appModel.dependentServices">
          <tool-tip infoMessage="Associated SSI Service Id"></tool-tip>
          <label for="orgDid"><strong>SSI Service Id: </strong></label>
          <input type="text" class="form-control" id="orgDid" v-model="appModel.dependentServices[0]" disabled
            aria-describedby="orgNameHelp" />
        </div>

        <div class="form-group" v-if="appModel.domain">
          <tool-tip infoMessage="Select issuer DID"></tool-tip>
          <label for="selectService"><strong>Select Issuer DID<span style="color: red">*</span>:
            </strong></label>
          <HfSelect
            v-if="!appModel.issuerDid"
            id="domain-issuer-did"
            v-model="appModel.issuerDid"
            :options="associatedSSIServiceDIDOptions"
            placeholder="Select a DID"
            :has-more="associatedSSIServiceDIDs.length < selectedDIDTotalCount"
            :scroll-only="true"
            :loading="isLoadingDIDPage"
            @load-more="loadMoreDIDs"
            @change="resolveDid"
          />
          <input type="text" class="form-control" id="orgDid" v-model="appModel.issuerDid" disabled
            aria-describedby="orgNameHelp" />
        </div>
        <div class="form-group" v-if="appModel.domain && appModel.issuerDid">
          <tool-tip infoMessage="Txt Record"></tool-tip>
          <label for="tenant"><strong>TXT Record: </strong></label>
          <div class="input-group mb-1">
            <input type="text" class="form-control" id="tenant" v-model="txtRecord" aria-describedby="orgNameHelp"
              disabled />
            <div class="input-group-append">
              <span class="input-group-text" id="basic-addon2">
                <i class="far fa-copy mt-1" @click="copyToClip(txtRecord, 'TXT Record')">
                </i>
              </span>
            </div>
          </div>
          <small><a target="_blank">{{
            `Please add the above TXT record in your domain (${domainFromOriginComputed}) for
              DNS-01
              validation. If you have any trouble setting the TXT record, contact your domain service provider for
              help. Once updated, kindly click on 'Verify' button to verify your domain.`
              }}
            </a></small>
        </div>
      </div>
      <div class="text-center mt-3" v-if="txtRecord">
        <hf-buttons name="Verify" class="btn btn-primary text-center" @executeAction="verifyDNS01"></hf-buttons>
      </div>
    </hf-pop-up>

    <hf-pop-up id="entity-secretKey-popup" Header="API Secret Key">
      <div class="mt-2" v-if="apiKeySecret != ''">
        <p>
          Make sure to copy and save it securely. If lost, this key can not be
          recovered. However, you can regenerate a new one.
        </p>
        <p>
          Use this key to authenticate your server. See '<a
            href="https://docs.hypersign.id/entity-studio/api-doc/authentication" target="_blank">API reference</a>'
          documentation for more.
        </p>
        <HfFlashNotification class="mt-2" v-if="apiKeySecret != ''" :text="`${apiKeySecret}`" type="API Secret Key"
          description="Your API Secret Key" @click="onHfFlashClick()"></HfFlashNotification>
      </div>
    </hf-pop-up>

    <hf-pop-up id="entity-delete-service-confirmation-popup" Header="Delete Service Confirmation">
      <div>
        <p style="color: #ff5400de">
          Warning: This is a destructive feature. It will clean all your metadata and delete your data vault. If you
          sure you want to delete this service, please enter the service Id:
        </p>
        <input type="text" class="form-control" id="appId" v-model="appIdToGenerateSecret"
          aria-describedby="selected App Id" placeholder="Enter Service Id" />
        <div class="text-center mt-3">
          <hf-buttons name="Delete" class="btn btn-primary text-center" customClass="btn btn-danger"
            iconClass="fa fa-trash-alt" @executeAction="deleteOrg"></hf-buttons>
        </div>
      </div>
    </hf-pop-up>
    <hf-pop-up id="entity-linked-service-detail-popup" Header="Linked Service Detail">
      <div>
        <p style="color: #ff5400de;" v-html="formattedErrorMessage"></p>
        <div class="text-center mt-3">
          <hf-buttons name="Ok" class="btn btn-primary text-center" customClass="btn btn-danger"
            @executeAction="closeLinkedServiceDetailPopup"></hf-buttons>
        </div>
      </div>
    </hf-pop-up>

    <StudioSideBar :title="edit ? 'Edit Service' : 'Add Service'">
      <v-form class="container">
        <div class="form-group" v-if="edit === true">
          <tool-tip infoMessage="Your Service Id"></tool-tip>
          <label for="orgDid"><strong>Service Id<span style="color: red">*</span>:
            </strong></label>

          <div class="input-group mb-3">
            <input type="text" class="form-control" id="orgDid" v-model="appModel.appId" aria-describedby="orgNameHelp"
              disabled />
            <div class="input-group-append">
              <span class="input-group-text" id="basic-addon2">
                <i class="far fa-copy mt-1" @click="copyToClip(appModel.appId, 'Service Id')">
                </i>
              </span>
            </div>
          </div>
        </div>

        <div class="form-group">
          <tool-tip infoMessage="Name of the service, upto 20 chars"></tool-tip>
          <label for="orgName"><strong>Name<span style="color: red">*</span>:</strong></label>
          <input type="text" class="form-control" id="orgName" v-model="appModel.appName"
            placeholder="Enter service name (max 20 chars)" />
        </div>

        <div class="form-group">
          <tool-tip infoMessage="Give a description for application, upto 100 chars"></tool-tip>
          <label for="orgName"><strong>Description:</strong></label>
          <textarea class="form-control" v-model="appModel.description" rows="3"
            placeholder="Enter meaningful description for your app, max 100 chars"></textarea>
        </div>

        <div class="form-group">
          <tool-tip infoMessage="Monolog Url"></tool-tip>
          <label for="orgDid"><strong>Logo: </strong></label>
          <LogoUploader v-model="appModel.logoUrl"></LogoUploader>
        </div>

        <div class="form-group">
          <tool-tip infoMessage="Your domain"></tool-tip>
          <label for="domain"><strong>Domain (Origin)<span style="color: red">*</span>:
            </strong></label>
          <div class="input-group mb-1">
            <input type="text" class="form-control" id="domain" placeholder="https://yourdomain.com"
              v-model="appModel.domain" aria-describedby="orgDomain" :disabled="appModel.hasDomainVerified &&
                appModel.domainLinkageCredentialString
                " />
            <div class="input-group-append" v-if="appModel.hasDomainVerified">
              <span class="input-group-text" id="basic-addon2">
                <i class="fa fa-check p-1" style="color: green"></i> Verified
              </span>
            </div>
          </div>
          <small>{{ domainFromOriginComputed }}</small>
        </div>

        <div class="form-group"
          v-if="edit === true && appModel.services.length > 0 && appModel.services[0].id != 'QUEST'">
          <tool-tip infoMessage="Your Encrypted Data Vault id"></tool-tip>
          <label for="orgDid"><strong>Encrypted Data Vault Id: </strong></label>
          <input type="text" class="form-control" id="orgDid" v-model="appModel.edvId" aria-describedby="orgNameHelp"
            disabled />
        </div>
        <div class="form-group" v-if="edit === true &&
          appModel.services.length > 0 &&
          appModel.services[0].id === 'CAVACH_API' &&
          appModel?.dependentServices &&
          appModel?.dependentServices[0]">
          <tool-tip infoMessage="Your Linked SSI Service Id"></tool-tip>
          <label for="linkedServiceId"><strong>Linked SSI Service Id: </strong></label>

          <div class="input-group mb-1">
            <input type="text" class="form-control" id="orgDid" v-model="appModel.dependentServices[0]"
              aria-describedby="orgSSiServiceHelp" disabled />
            <div class="input-group-append">
              <span class="input-group-text" style="cursor: pointer;"
                @click="copyToClip(appModel.dependentServices[0], 'Linked SSI Service Id')">
                <i class="far fa-copy"></i>
              </span>
            </div>
          </div>
        </div>
        <div class="form-group" v-if="edit === true">
          <tool-tip infoMessage="Your tenant URL"></tool-tip>
          <label for="tenant"><strong>Tenant URL: </strong></label>
          <div class="input-group mb-1">
            <input type="text" class="form-control" id="tenant" v-model="appModel.tenantUrl"
              aria-describedby="orgNameHelp" disabled />
            <div class="input-group-append">
              <span class="input-group-text" id="basic-addon2">
                <i class="far fa-copy mt-1" @click="copyToClip(appModel.tenantUrl, 'Tenant URL')">
                </i>
              </span>
            </div>
          </div>
          <small><a :href="`${swaggerAPIdoc}`" target="_blank">Open API Doc (Swagger)</a></small>
        </div>

        <div class="form-group" v-if="
          edit === true &&
          (appModel.services && appModel.services.length) > 0 &&
          appModel.services[0].id == 'SSI_API'
        ">
          <tool-tip infoMessage=" Your wallet address"></tool-tip>
          <label for="orgDid"><strong>Wallet Address: </strong></label>
          <div class="input-group mb-1">
            <input type="text" class="form-control" id="orgDid" v-model="appModel.walletAddress"
              aria-describedby="orgNameHelp" disabled />
            <div class="input-group-append">
              <span class="input-group-text" id="basic-addon2">
                <i class="far fa-copy mt-1" @click="copyToClip(appModel.walletAddress, 'Wallet address')">
                </i>
              </span>
            </div>
          </div>
          <small><a :href="`${$config.explorer.BASE_URL}/account/${appModel.walletAddress}`" target="_blank">Click here
              to view wallet balance</a></small>
        </div>

        <div class="form-group" v-if="edit === false">
          <tool-tip infoMessage="Select a service type"></tool-tip>
          <label for="selectService"><strong>Service Type<span style="color: red">*</span>:
            </strong></label>
          <select class="custom-select" id="selectService" v-model="selectedServiceId">
            <option :value="eachService.id" v-for="eachService in selectServicesOptions" v-bind:key="eachService.id">
              {{ eachService.name }}
            </option>
          </select>
          <small>{{ serviceDescrition }}</small>
        </div>

        <!-- <div v-if="selectedServiceId == 'CAVACH_API'" class="container mb-2" style="border: 1px solid #80808038;border-radius: 5px;"> -->

        <div class="form-group card" v-if="selectedServiceId == 'CAVACH_API'">
          <b-card-header header-tag="header" class="p-1 border-0 accordin-header theme-color" role="tab">
            <b-button block v-b-toggle.accordion-1 style="text-decoration:none; color:#212529;" variant="secondary"
              :aria-expanded="issuerConfigVisible ? 'true' : 'false'"
              @click="issuerConfigVisible = !issuerConfigVisible" aria-controls="collapse-1"
              class="text-left border-0 theme-color bg-transparant" title="Create schema configuration">Issuer
              Configurations
              <i :class="!issuerConfigVisible ? 'fa fa-arrow-down' : 'fa fa-arrow-up'" style="float:right;"></i>
            </b-button>
          </b-card-header>

          <b-collapse id="collapse-1" class="mt-2" v-model="issuerConfigVisible" style="padding:10px">
            <div class="form-group" v-if="
              selectedServiceId == 'CAVACH_API' ||
              (appModel.services &&
                appModel.services.length > 0 &&
                appModel.services[0].id == 'CAVACH_API')
            ">
              <tool-tip infoMessage="KYC service need to be associated with a SSI service"></tool-tip>
              <label for="selectService"><strong>SSI Service<span style="color: red">*</span>:
                </strong></label>
              <select class="custom-select" id="selectSSIService" v-model="selectedAssociatedSSIAppId"
                @change="onSSIServiceChange($event)">
                <option value="" disabled>Select SSI Service</option>
                <option :value="eachSSIApp.appId" v-for="eachSSIApp in getAppsWithSSIServices"
                  v-bind:key="eachSSIApp.appId">
                  <div>{{ eachSSIApp.appName }} ( {{ eachSSIApp.appId }} )</div>
                </option>
              </select>
              <!-- <small>{{ serviceDescrition }}</small> -->
            </div>

            <div class="form-group" v-if="
              (selectedServiceId == 'CAVACH_API' ||
                (appModel.services &&
                  appModel.services.length > 0 &&
                  appModel.services[0].id == 'CAVACH_API')) &&
              selectedAssociatedSSIAppId
            ">
              <tool-tip infoMessage="Select issuer DID for this app"></tool-tip>
              <label for="selectService"><strong>Select Issuer DID<span style="color: red">*</span>:
                </strong></label>
              <HfSelect
                id="app-issuer-did"
                v-model="appModel.issuerDid"
                :options="associatedSSIServiceDIDOptions"
                placeholder="Select a DID"
                :has-more="associatedSSIServiceDIDs.length < selectedDIDTotalCount"
                :scroll-only="true"
                :loading="isLoadingDIDPage"
                @load-more="loadMoreDIDs"
                @change="resolveDid"
              />
            </div>

            <div class="form-group" v-if="
              (selectedServiceId == 'CAVACH_API' ||
                (appModel.services &&
                  appModel.services.length > 0 &&
                  appModel.services[0].id == 'CAVACH_API')) &&
              selectedAssociatedSSIAppId && appModel.issuerDid
            ">
              <tool-tip infoMessage="Choose a signing key"></tool-tip>
              <label for="selectService"><strong>Signing Key<span style="color: red">*</span>:
                </strong></label>
              <select class="custom-select" id="selectService" v-model="appModel.issuerVerificationMethodId">
                <option value="">Select a Signing Key</option>
                <option v-for="vm in issuerVerificationMethodIds" :value="vm.id" :key="vm.id">
                  {{ truncate(vm.id, 40) + ' (' + vm.type + ')' }}
                </option>
              </select>

            </div>

          </b-collapse>
        </div>


        <!-- </div> -->

        <div class="form-group" v-if="edit === true">
          <tool-tip infoMessage="Select an environment"></tool-tip>
          <label for="selectService"><strong>Select Environment<span style="color: red">*</span>:
            </strong></label>
          <select class="custom-select" id="selectService" v-model="appModel.env">
            <option value="dev">Development</option>
            <option value="prod">Production</option>
          </select>
        </div>

        <div class="form-group">
          <tool-tip
            infoMessage="Listed origins allowed to make CORS requests. Enter comman seperated URLs to whitelist"></tool-tip>
          <label for="orgName"><strong>Allowed Origins (CORS):</strong></label>
          <CorsChipsInput
            v-model="appModel.whitelistedCors"
            placeholder="Add CORS origin (e.g., https://api.example.com, https://localhost:3000)"
          />
        </div>

        <div class="form-group" v-if="edit">
          <hf-buttons name="Update" class="btn btn-primary" @executeAction="updateAnAppAPIServer()"></hf-buttons>
        </div>
        <div class="form-group" v-else>
          <hf-buttons name="Save" @executeAction="createAnApp()"></hf-buttons>
        </div>
      </v-form>
    </StudioSideBar>

    <v-row dense v-if="aSuperAdminUser ? appList.length > 0 : getAppsWithKYCServices.length > 0" class="mt-2">
      <v-col>
        <!-- Admins see only the KYC tab, so its tab strip is hidden -->
        <b-tabs content-class="mt-0" :nav-wrapper-class="aSuperAdminUser ? '' : 'd-none'">
          <b-tab v-if="aSuperAdminUser" active class="bg-white p-2">
            <template #title>
              <b-icon icon="credit-card" aria-hidden="true" small></b-icon><strong> {{ 'Self Sovereign Identity (' +
                getAppsWithSSIServices.length + ')' }}</strong>
            </template>

            <v-row dense v-if="getAppsWithSSIServices.length > 0">
              <v-col v-for="eachOrg in getAppsWithSSIServices" :key="eachOrg.appId" cols="3">
                <v-card max-width="344" outlined @click="switchOrg(eachOrg.appId, 'SSI_API')" class="serviceCard">
                  <v-list-item three-line>
                    <v-list-item-content>
                      <div class="text-overline mb-4">
                        {{ formattedAppName(eachOrg.appName).toUpperCase() }}
                      </div>
                      <v-list-item-subtitle>{{
                        truncate(
                          eachOrg.description ||
                          "No description for this app..",
                          70
                        )
                      }}</v-list-item-subtitle>
                    </v-list-item-content>
                    <v-list-item-avatar class="logo-container" size="60"><AppLogo :src="eachOrg.logoUrl" :name="eachOrg.appName" :seed="formattedAppName(eachOrg.appId)" :size="60" /></v-list-item-avatar>
                  </v-list-item>

                  <v-list-item-content style="padding: 10px">
                    <b-card-text>
                      <small class="card-field-label">Service Id:</small>
                      <div class="apiKeySecret" @click.stop="copyToClip(eachOrg.appId, 'Service Id')"
                        title="Copy Service Id">
                        {{ truncate(eachOrg.appId, 35) }}
                        <i class="far fa-copy" style="float: right"></i>
                      </div>
                    </b-card-text>
                    <b-card-text>
                      <small class="card-field-label">Tenant Url:</small>
                      <div class="apiKeySecret" @click.stop="
                        copyToClip(eachOrg.tenantUrl, 'Tenant Url')
                        " title="Copy Tenant Url">
                        {{ truncate(eachOrg.tenantUrl, 43) }}
                        <i class="far fa-copy" style="float: right"></i>
                      </div>
                    </b-card-text>
                  </v-list-item-content>

                  <div style="text-align: end;display: block;">
                    <!-- <span class="badge rounded-pill bg-danger mx-1" title="Click to generate a new API Secret Key"
                          style="cursor: pointer; color: white" @click.stop="openSecretkeyPopUp(eachOrg.appId)">
                          <i class="fa fa-key"></i> Secret
                        </span>

                        <span class="badge rounded-pill bg-info mx-1" @click.stop="editOrg(eachOrg.appId)"
                          title="Click to edit the app" style="cursor: pointer; color: white">
                          <i class="fas fa-pencil-alt"></i>
                          Edit</span>

                        <span class="mx-1" @click.stop="openDeleteServicePopUp(eachOrg.appId)"
                          title="Click to delete the app" style="cursor: pointer; color: red">
                          <i class="fa fa-trash-alt" aria-hidden="true"></i>
                        </span> -->

                    <b-dropdown size="sm" variant="link" toggle-class="text-decoration-none" no-caret dropright
                      menu-class="dropDownPopup">
                      <template #button-content>
                        <b-icon size="sm" style="color: grey" icon="list" aria-hidden="true"></b-icon>
                      </template>

                      <b-dropdown-item-button style="text-align: left"
                        @click.stop="openSecretkeyPopUp(eachOrg.appId)"><i class="fa fa-key mt-1"
                          aria-hidden="true"></i> Generate API Secret
                      </b-dropdown-item-button>
                      <b-dropdown-item-button style="text-align: left" @click.stop="editOrg(eachOrg.appId)"><i
                          class="fas fa-pencil-alt mt-1" aria-hidden="true"></i> Edit Service
                      </b-dropdown-item-button>
                      <b-dropdown-item-button v-if="canDeleteApp" style="text-align: left"
                        @click.stop="openDeleteServicePopUp(eachOrg.appId)"><i class="fa fa-trash-alt mt-1"></i> Delete
                        Service</b-dropdown-item-button>
                    </b-dropdown>
                  </div>
                </v-card>
              </v-col>
            </v-row>
            <div class="new-service-popup" v-else>
              <h3 class="" style="text-align: left">Spin up your SSI service!</h3>
              <hf-buttons v-if="canCreateService('SSI_API')" name=" Create" iconClass="fa fa-plus" style="text-align: right" class="ml-auto mt-2"
                @executeAction="openSlider('SSI_API')">
              </hf-buttons>
            </div>
          </b-tab>

          <b-tab class="bg-white p-2">

            <template #title>
              <b-icon icon="person-fill" aria-hidden="true" small></b-icon><strong> {{ 'Know Your Customer (' +
                getAppsWithKYCServices.length + ')'
              }}</strong>
            </template>

            <v-row dense v-if="getAppsWithKYCServices.length > 0">
              <v-col v-for="eachOrg in getAppsWithKYCServices" :key="eachOrg.appId" cols="3">
                <v-card max-width="344" outlined @click="switchOrg(eachOrg.appId, 'CAVACH_API')" class="serviceCard">
                  <v-list-item three-line>
                    <v-list-item-content>
                      <div class="text-overline mb-4">
                        {{ formattedAppName(eachOrg.appName).toUpperCase() }}
                      </div>
                      <v-list-item-subtitle>{{
                        truncate(
                          eachOrg.description ||
                          "No description for this app..",
                          70
                        )
                      }}</v-list-item-subtitle>
                    </v-list-item-content>
                    <v-list-item-avatar class="logo-container" size="60"><AppLogo :src="eachOrg.logoUrl" :name="eachOrg.appName" :seed="formattedAppName(eachOrg.appId)" :size="60" /></v-list-item-avatar>
                  </v-list-item>

                  <v-list-item-content style="padding: 10px">
                    <b-card-text>
                      <small class="card-field-label">Service Id:</small>
                      <div class="apiKeySecret" @click.stop="copyToClip(eachOrg.appId, 'Service Id')"
                        title="Copy Service Id">
                        {{ truncate(eachOrg.appId, 30) }}
                        <i class="far fa-copy" style="float: right"></i>
                      </div>
                    </b-card-text>
                    <b-card-text>
                      <small class="card-field-label">Tenant Url:</small>
                      <div class="apiKeySecret" @click.stop="
                        copyToClip(eachOrg.tenantUrl, 'Tenant Url')
                        " title="Copy Tenant Url">
                        {{ truncate(eachOrg.tenantUrl, 30) }}
                        <i class="far fa-copy" style="float: right"></i>
                      </div>
                    </b-card-text>
                  </v-list-item-content>

                  <div style="text-align: end;display: block;">
                    <!-- <span class="badge rounded-pill bg-danger mx-1" title="Click to generate a new API Secret Key"
                          style="cursor: pointer; color: white" @click.stop="openSecretkeyPopUp(eachOrg.appId)">
                          <i class="fa fa-key"></i> Secret
                        </span>

                        <span class="badge rounded-pill bg-info mx-1" @click.stop="editOrg(eachOrg.appId)"
                          title="Click to edit the app" style="cursor: pointer; color: white">
                          <i class="fas fa-pencil-alt"></i>
                          Edit</span>

                        <span class="mx-1" @click.stop="openDeleteServicePopUp(eachOrg.appId)"
                          title="Click to delete the app" style="cursor: pointer; color: red">
                          <i class="fa fa-trash-alt" aria-hidden="true"></i>
                        </span> -->

                    <span class="badge bg-secondary text-white mx-1" v-if="eachOrg.env == 'dev'">{{ eachOrg.env
                      }}</span>
                    <span class="badge bg-success text-white mx-1" v-else>{{ eachOrg.env }}</span>
                    <span class="badge rounded-pill bg-warning text-dark" @click.stop="verifyDomainOpenPopup(eachOrg)"
                      title="Click to verify your domain" v-if="
                        !eachOrg.hasDomainVerified &&
                        eachOrg.dependentServices[0]
                      ">
                      <i class="fa fa-check"></i>
                      Domain</span>
                    <b-dropdown size="sm" variant="link" toggle-class="text-decoration-none" no-caret dropright
                      menu-class="dropDownPopup">
                      <template #button-content>
                        <b-icon size="sm" style="color: grey" icon="list" aria-hidden="true"></b-icon>
                      </template>

                      <b-dropdown-item-button style="text-align: left"
                        @click.stop="openSecretkeyPopUp(eachOrg.appId)"><i class="fa fa-key mt-1"
                          aria-hidden="true"></i> Generate API Secret
                      </b-dropdown-item-button>
                      <b-dropdown-item-button style="text-align: left" @click.stop="editOrg(eachOrg.appId)"><i
                          class="fas fa-pencil-alt mt-1" aria-hidden="true"></i> Edit Service
                      </b-dropdown-item-button>
                      <b-dropdown-item-button v-if="canDeleteApp" style="text-align: left"
                        @click.stop="openDeleteServicePopUp(eachOrg.appId)"><i class="fa fa-trash-alt mt-1"></i> Delete
                        Service</b-dropdown-item-button>
                    </b-dropdown>
                  </div>
                </v-card>
              </v-col>
            </v-row>
            <div class="new-service-popup" v-else>
              <h3 style="text-align: left">Spin up your KYC service!</h3>
              <hf-buttons v-if="canCreateService('CAVACH_API')" name=" Create" iconClass="fa fa-plus" style="text-align: right" class="ml-auto mt-2"
                @executeAction="openSlider('CAVACH_API')">
              </hf-buttons>
            </div>
          </b-tab>

          <b-tab v-if="aSuperAdminUser" class="bg-white p-2">

            <template #title>
              <b-icon icon="list-task" aria-hidden="true" small></b-icon><strong> {{ 'Quest (' +
                getAppsWithQuestServices.length + ')'
              }}</strong>
            </template>


            <v-row dense v-if="getAppsWithQuestServices.length > 0">
              <v-col v-for="eachOrg in getAppsWithQuestServices" :key="eachOrg.appId" cols="3">
                <v-card max-width="344" outlined @click="switchOrg(eachOrg.appId, 'CAVACH_API')" class="serviceCard">
                  <v-list-item three-line>
                    <v-list-item-content>
                      <div class="text-overline mb-4">
                        {{ formattedAppName(eachOrg.appName).toUpperCase() }}
                      </div>
                      <v-list-item-subtitle>{{
                        truncate(
                          eachOrg.description ||
                          "No description for this app..",
                          70
                        )
                      }}</v-list-item-subtitle>
                    </v-list-item-content>
                    <v-list-item-avatar class="logo-container" size="60"><AppLogo :src="eachOrg.logoUrl" :name="eachOrg.appName" :seed="formattedAppName(eachOrg.appId)" :size="60" /></v-list-item-avatar>
                  </v-list-item>

                  <v-list-item-content style="padding: 10px">
                    <b-card-text>
                      <small class="card-field-label">Service Id:</small>
                      <div class="apiKeySecret" @click.stop="copyToClip(eachOrg.appId, 'Service Id')"
                        title="Copy Service Id">
                        {{ truncate(eachOrg.appId, 30) }}
                        <i class="far fa-copy" style="float: right"></i>
                      </div>
                    </b-card-text>
                    <b-card-text>
                      <small class="card-field-label">Tenant Url:</small>
                      <div class="apiKeySecret" @click.stop="
                        copyToClip(eachOrg.tenantUrl, 'Tenant Url')
                        " title="Copy Tenant Url">
                        {{ truncate(eachOrg.tenantUrl, 30) }}
                        <i class="far fa-copy" style="float: right"></i>
                      </div>
                    </b-card-text>
                  </v-list-item-content>


                  <div style="text-align: end;display: block;">
                    <!-- <span class="badge rounded-pill bg-danger mx-1" title="Click to generate a new API Secret Key"
                          style="cursor: pointer; color: white" @click.stop="openSecretkeyPopUp(eachOrg.appId)">
                          <i class="fa fa-key"></i> Secret
                        </span>

                        <span class="badge rounded-pill bg-info mx-1" @click.stop="editOrg(eachOrg.appId)"
                          title="Click to edit the app" style="cursor: pointer; color: white">
                          <i class="fas fa-pencil-alt"></i>
                          Edit</span>

                        <span class="mx-1" @click.stop="openDeleteServicePopUp(eachOrg.appId)"
                          title="Click to delete the app" style="cursor: pointer; color: red">
                          <i class="fa fa-trash-alt" aria-hidden="true"></i>
                        </span> -->

                    <span class="badge bg-secondary text-white mx-1" v-if="eachOrg.env == 'dev'">{{ eachOrg.env
                      }}</span>
                    <span class="badge bg-success text-white mx-1" v-else>{{ eachOrg.env }}</span>
                    <span class="badge rounded-pill bg-warning text-dark" @click.stop="verifyDomainOpenPopup(eachOrg)"
                      title="Click to verify your domain" v-if="
                        !eachOrg.hasDomainVerified &&
                        eachOrg.dependentServices[0]
                      ">
                      <i class="fa fa-check"></i>
                      Domain</span>
                    <b-dropdown size="sm" variant="link" toggle-class="text-decoration-none" no-caret dropright
                      menu-class="dropDownPopup">
                      <template #button-content>
                        <b-icon size="sm" style="color: grey" icon="list" aria-hidden="true"></b-icon>
                      </template>

                      <b-dropdown-item-button style="text-align: left"
                        @click.stop="openSecretkeyPopUp(eachOrg.appId)"><i class="fa fa-key mt-1"
                          aria-hidden="true"></i> Generate API Secret
                      </b-dropdown-item-button>
                      <b-dropdown-item-button style="text-align: left" @click.stop="editOrg(eachOrg.appId)"><i
                          class="fas fa-pencil-alt mt-1" aria-hidden="true"></i> Edit Service
                      </b-dropdown-item-button>
                      <b-dropdown-item-button v-if="canDeleteApp" style="text-align: left"
                        @click.stop="openDeleteServicePopUp(eachOrg.appId)"><i class="fa fa-trash-alt mt-1"></i> Delete
                        Service</b-dropdown-item-button>
                    </b-dropdown>
                  </div>

                  <!-- <v-card-actions>
                  <div>
                    <span style="float: left">
                        <span class="badge bg-secondary text-white mx-1" v-if="eachOrg.env == 'dev'">{{ eachOrg.env
                          }}</span>
                        <span class="badge bg-success text-white mx-1" v-else>{{ eachOrg.env }}</span>

                        <span class="badge rounded bg-light mx-1" v-if="eachOrg.domain && eachOrg.hasDomainVerified">
                          <a @click.stop :href="eachOrg.domain" target="_blank" style="text-decoration: none">{{
                            domainFromOrigin(eachOrg.domain) }}</a>
                        </span>
                      </span>
                      <span class=" " style="float: right">
                        <span class="badge rounded-pill bg-warning text-dark mx-1"
                          @click.stop="verifyDomainOpenPopup(eachOrg)" title="Click to verify your domain" v-if="
                            !eachOrg.hasDomainVerified &&
                            eachOrg.dependentServices[0]
                          ">
                          <i class="fa fa-check"></i>
                          Domain</span>

                        <span class="badge rounded-pill bg-danger mx-1" @click.stop="openSecretkeyPopUp(eachOrg.appId)"
                          title="Click to generate a new API Secret Key" style="cursor: pointer; color: white">
                          <i class="fa fa-key"></i>
                          Secret</span>

                        <span class="badge rounded-pill bg-info mx-1" @click.stop="editOrg(eachOrg.appId)"
                          title="Click to edit the app" style="cursor: pointer; color: white">
                          <i class="fas fa-pencil-alt"></i>
                          Edit
                        </span>

                        <span class="mx-1" @click.stop="openDeleteServicePopUp(eachOrg.appId)"
                          title="Click to delete the app" style="cursor: pointer; color: red">
                          <i class="fa fa-trash-alt" aria-hidden="true"></i>
                        </span>
                      </span>
                  </div>
                </v-card-actions> -->
                </v-card>
              </v-col>
            </v-row>
            <div class="new-service-popup" v-else>
              <b-skeleton-wrapper :loading="isLoading">
                <template #loading>
                  <b-card>
                    <b-skeleton width="85%"></b-skeleton>
                    <b-skeleton width="55%"></b-skeleton>
                    <b-skeleton width="70%"></b-skeleton>
                  </b-card>
                </template>
              </b-skeleton-wrapper>
              <h3 class="" style="text-align: left">Spin up your Quest service!</h3>
              <hf-buttons v-if="canCreateService('QUEST')" name=" Create" iconClass="fa fa-plus" style="text-align: right" class="ml-auto mt-2"
                @executeAction="openSlider('QUEST')">
              </hf-buttons>
            </div>
          </b-tab>
        </b-tabs>
      </v-col>
    </v-row>

  </div>
</template>

<style scoped>
.admin-services { color: #1e293b; }
.admin-services-header { margin-bottom: 14px; text-align: left; }
.admin-services-header h4 { margin: 0; }
.admin-services-header p { margin: 4px 0 0; color: #64748b; font-size: 0.875rem; }
.admin-service-cta { display: flex; align-items: center; gap: 16px; padding: 22px 24px; border: 1px solid #e5e7eb; border-radius: 7px; background: #f7f9fc; text-align: left; }
.admin-service-cta-icon { display: inline-flex; flex: 0 0 auto; width: 48px; height: 48px; align-items: center; justify-content: center; border-radius: 50%; background: #eceeef; color: #6c757d; font-size: 24px; }
.admin-service-cta-body { flex: 1 1 auto; min-width: 0; }
.admin-service-cta-body h5 { margin: 0; color: #1e293b; font-size: 1rem; font-weight: 600; }
.admin-service-cta-body p { margin: 4px 0 0; color: #64748b; font-size: 0.875rem; line-height: 1.5; }
.admin-service-cta-button { display: inline-flex; flex: 0 0 auto; align-items: center; min-height: 36px; padding: 0 16px; border: 1px solid #6c757d; border-radius: 5px; background: #6c757d; color: #fff; font-size: 0.8125rem; font-weight: 700; text-decoration: none; }
.admin-service-cta-button:hover { border-color: #545b62; background: #5a6268; color: #fff; text-decoration: none; }
@media (max-width: 640px) {
  .admin-service-cta { flex-direction: column; align-items: flex-start; }
}

.serviceCard {
  border-radius: 8px;
  box-shadow: 0 0 2rem 0 rgba(136, 152, 170, .15);
  position: relative;
  display: -ms-flexbox;
  display: flex;
  -ms-flex-direction: column;
  -webkit-box-orient: vertical;
  -webkit-box-direction: normal;
  flex-direction: column;
  min-width: 0;
  word-wrap: break-word;
  background-color: #fff;
  background-clip: border-box;
  border: 1px solid rgba(0, 0, 0, .125);
}

.theme-color {
  background-color: #80808078;
  color: #212529;
}

.bg-transparant {
  background-color: transparent !important;
  color: #212529;
}

.v-card__actions button {
  background: transparent;
  border: 0;
  color: grey;
}

/* .nav-tabs .nav-link.active {
  border-radius: 0px 20px 0px 0px;
  border-bottom: 1px solid white;
} */

.overlay {
  background: rgba(0, 0, 0, 0.323);
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 20px;
}

.card-image {
  border-radius: 20px 20px 0px 0px;
  height: 120px;
  width: 120px;
  margin-left: 27%;
  opacity: 0.7;
  margin: 20px;
  cursor: grab;
}

/* .card {
  box-shadow: 0 0 2rem 0 rgb(136 152 170 / 15%);
  border-radius: 20px;
} */

.icons {
  cursor: pointer;
  padding: 4px;
}

.icons.danger {
  color: rgba(255, 0, 0, 0.589);
}

.icons:hover {
  border-radius: 10px;
  font-weight: bold;
  background-color: rgb(155, 153, 153);
  color: white;
}

.card-field-label {
  color: grey;
  font-weight: bold;
}

.bcard {
  min-height: 210px;
  max-height: 200px;
  min-width: 400px;
  max-width: 450px;
  float: left;
  margin: 10px;
}

.bcard:hover {
  box-shadow: 0 0 2px 5px rgba(251, 161, 82, 0.268);
  cursor: pointer;
}

.logoImg {
  width: 60px;
  height: 60px;
}

.center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.appCard {
  max-width: 30rem;
  margin-top: 10px;
  height: 13rem;
  min-height: 100px;
}

.apiKeySecret {
  cursor: pointer;
  padding: 5px;
  font-size: larger;
  margin-top: 5px;
  border-radius: 5px;
  border: 1px solid #8080802b;
  padding-right: 10px;
}

.apiKeySecret:hover {
  font-weight: bolder;
  background: #f1f1f1;
  border: 1px solid grey
}

.far {
  cursor: pointer;
  color: grey;
  display: inline;
  padding-left: 5px;
}

.container {
  padding: 20px;
  text-align: left;
}

.eventCard {
  border-left: 10px solid var(--ds-background-accent-red-subtler, #905ab029);
}

.eventCard:hover {
  box-shadow: rgba(0, 0, 0, 0.35) 0px 5px 10px;
  cursor: pointer;
}

.scroll {
  padding-top: 1em;
  overflow: auto;
  height: 490px;
}

.new-service-popup {
  padding: 20px;
  background: #8080801c;
  border-radius: 10px;
}


</style>

<script>
import HfPopUp from "../components/element/hfPopup.vue";
import AppLogo from "../components/element/AppLogo.vue";
import StudioSideBar from "../components/element/StudioSideBar.vue";
import UtilsMixin from "../mixins/utils";
import { isEmpty } from "../mixins/fieldValidation";
import HfButtons from "../components/element/HfButtons.vue";
import HfSelect from "../components/element/HfSelect.vue";
import ToolTip from "../components/element/ToolTip.vue";
import messages from "../mixins/messages";
import EventBus from "../eventbus";
import { mapGetters, mapState, mapActions, mapMutations } from "vuex";
import HfFlashNotification from "../components/element/HfFlashNotification.vue";
import { sanitizeUrl } from "../utils/common";
// import DeployOnChainKYC from "../components/deploy-onchain-kyc-popup/deploy.vue";
import DomainLinkage from "@hypersign-protocol/domain-linkage-verifier";
import config from "../config";
import {isValidOrigin} from '../mixins/fieldValidation.js';
import LogoUploader from "../components/element/LogoUploader.vue";
import CorsChipsInput from "../components/element/CorsChips.vue";
import {normalizeCorsOrigin} from '../utils/utils.js'
export default {
  name: "AppList",
  computed: {
    // Hidden for team members whose role can't delete apps (owners can always delete)
    canDeleteApp() {
      return this.$store.getters['mainStore/hasAccess']('DASHBOARD', 'DELETE_SERVICE');
    },
    ...mapState({
      appList: (state) => state.mainStore.appList,
      totalAppCount: (state) => state.mainStore.totalAppCount,
      didPaginationByService: (state) => state.mainStore.didPaginationByService,
      didListsByService: (state) => state.mainStore.didListsByService,
    }),
    ...mapGetters("mainStore", [
      "getUserDetails",
      "getAppByAppId",
      "getAllServices",
      "getServiceById",
      "getAppsWithSSIServices",
      "getAppsWithKYCServices",
      "getAppsWithQuestServices",
      "getUserAccessList",
    ]),
    associatedSSIServiceDIDOptions() {
      return this.associatedSSIServiceDIDs.map(did => ({ value: did, text: did }));
    },
    selectedDIDTotalCount() {
      const serviceId = this.selectedAssociatedSSIAppId || this.appModel?.dependentServices?.[0];
      return serviceId ? this.didPaginationByService?.[String(serviceId)]?.totalCount || 0 : 0;
    },
    aSuperAdminUser() {
      return this.userDetails.role === "SUPER_ADMIN"
    },
    // Super admins can create any number of apps; admins can only create a single KYC app
    // What an admin without a KYC service is told, and the one action they can take
    adminServiceCta() {
      if (this.getAppsWithKYCServices.length > 0) return null;
      const title = 'Create your ID verification service';
      if (this.getAppsWithSSIServices.length > 0 && this.canCreateService('CAVACH_API')) {
        return {
          icon: 'mdi mdi-shield-account-outline', title,
          description: 'Set up an ID verification service under your organization to start verifying your users.',
          actionLabel: 'Create Service', showPlus: true, action: () => this.openSlider('CAVACH_API'),
        };
      }
      if (this.hasOnboardingRecord === false) {
        return {
          icon: 'mdi mdi-shield-account-outline', title,
          description: 'Complete your organization onboarding and we will set up your ID verification service.',
          actionLabel: 'Start Onboarding', action: () => this.goToOnboarding(),
        };
      }
      if (this.hasOnboardingRecord && this.onboardingStatus !== 'APPROVED') {
        return {
          icon: 'mdi mdi-clock-outline', title: 'Your workspace is being set up',
          description: 'Your ID verification service will appear here once your organization onboarding is processed.',
          actionLabel: 'View Status', action: () => this.goToOnboarding(),
        };
      }
      return {
        icon: 'mdi mdi-shield-account-outline', title: 'No ID verification service yet',
        description: 'Reach out to our team to set up an ID verification service under your organization.',
        actionLabel: 'Contact Support', href: `mailto:${config.app.supportEmails}`,
      };
    },
    canCreateAnyService() {
      return ['SSI_API', 'CAVACH_API', 'QUEST'].some(type => this.canCreateService(type))
    },
    domainFromOriginComputed() {
      try {
        const url = new URL(this.appModel.domain);
        return url.host;
      } catch (e) {
        return this.appModel.domain;
      }
    },
    formattedErrorMessage() {
      return this.linkedAppErrorMessage.replace(/\n/g, "<br>");
    },
    txtRecord() {
      return this.appModel.issuerDid
        ? "hypersign-domain-verification.did=" + this.appModel.issuerDid
        : null;
    },
    pages() {
      return Math.ceil(parseInt(this.totalAppCount) / 10);
    },
    selectServicesOptions() {
      return this.getAllServices;
    },
    serviceDescrition() {
      if (this.getServiceById(this.selectedServiceId)) {
        return this.getServiceById(this.selectedServiceId).description;
      } else {
        return "";
      }
    },
    swaggerAPIdoc() {
      if (this.appModel.tenantUrl) {
        if (this.appModel.services) {
          const service =
            this.appModel.services.length > 0
              ? this.appModel.services[0]
              : null;
          if (service) {
            if (service.swaggerAPIDocPath && !service?.type === 'SSI_API') {
              return (
                sanitizeUrl(this.appModel.tenantUrl) + service.swaggerAPIDocPath
              );
            }
          }
        }
        return sanitizeUrl(this.appModel.tenantUrl);
      } else {
        return "";
      }
    },
  },

  async mounted() {
    try {
      
      this.userDetails = this.getUserDetails
      this.setMainSideNavBar(false);

      const storeLoaded = await this.initializeStore();
      this.isLoading = true;

      // Admins have a single ID verification service: once it exists, open it instead of the services list
      if (storeLoaded && this.userDetails && this.userDetails.role === "ADMIN" && this.getAppsWithKYCServices.length > 0) {
        this.switchOrg(this.getAppsWithKYCServices[0].appId, 'CAVACH_API');
        return;
      }

      // Onboarding can be submitted only once per owner, so the onboarding record (not the app list) decides
      // whether to show the form. Anyone with no apps and no record must go through onboarding first.
      if (storeLoaded && (this.appList.length < 1 || (!this.aSuperAdminUser && this.getAppsWithSSIServices.length < 1))) {
        this.hasOnboardingRecord = await this.fetchHasOnboardingRecord();
        if (this.appList.length < 1 && this.hasOnboardingRecord === false) {
          this.setSelectedAppId("");
          this.$router.push("/studio/onboarding");
          return;
        }
      }

      // Otherwise land on the services list; onboarding status no longer drives a redirect
      this.setSelectedAppId("");
      this.landingResolved = true;
      this.isLoading = false;
      // if (firstKycService && Object.keys(firstKycService).length > 0) {
      //   this.setSelectedAppId(firstKycService.appId);
      //   this.switchOrg(firstKycService.appId, 'CAVACH_API');

      //   return
      // } else { // User has no kyc service
      //   this.setSelectedAppId("");
      //   this.$router.push("/studio/onboarding");
      //   /// take user to onboaring stepper
      // }

    } catch (e) {
      this.landingResolved = true;
      this.isLoading = false;
      this.notifyErr(e.message)
    }
  },
  data() {
    return {
      userDetails: {},
      linkedAppErrorMessage: "",
      issuerConfigVisible: false,
      onboardingCompleted: localStorage.getItem('onboardingCompleted') === 'true',
      hasOnboardingRecord: null,
      landingResolved: false,
      onboardingStatus: '',
      items: [
        {
          src: 'https://cdn.vuetifyjs.com/images/carousel/squirrel.jpg',
        },
        {
          src: 'https://cdn.vuetifyjs.com/images/carousel/sky.jpg',
        },
        {
          src: 'https://cdn.vuetifyjs.com/images/carousel/bird.jpg',
        },
        {
          src: 'https://cdn.vuetifyjs.com/images/carousel/planet.jpg',
        },
      ],
      selectedServiceId: "SSI_API",
      selectedAssociatedSSIAppId: "",
      edit: false,
      flash: null,
      isAdd: true,
      controllerValue: "",
      appIdToGenerateSecret: "",
      fullPage: true,
      isLoading: true,
      isProcessFinished: true,
      apiKeySecret: "",
      selectedAppId: "",
      appModel: {
        appId: "",
        apiKeySecret: "",
        appName: "",
        walletAddress: "",
        edvId: "",
        description: "",
        whitelistedCors: [],
        logoUrl: "",
        tenantUrl: "",
        services: [],
        dependentServices: [],
        env: "dev",
        issuerDid: null,
        issuerVerificationMethodId: null,
        domain: "",
        hasDomainVerified: false,
        domainLinkageCredentialString: "",
      },
      authToken: localStorage.getItem("authToken"),
      domain: "",
      associatedSSIServiceDIDs: [],
      issuerVerificationMethodIds: [],
      didPageLimit: 10,
      didPageCursor: 1,
      isLoadingDIDPage: false
    };
  },
  components: {
    LogoUploader,
    AppLogo,
    HfPopUp,
    StudioSideBar,
    HfButtons,
    ToolTip,
    HfFlashNotification,
    CorsChipsInput,
    HfSelect,
  },
  methods: {
    ...mapMutations("mainStore", ["updateAnApp", "setMainSideNavBar"]),
    ...mapMutations("mainStore", ["setSelectedAppId"]),
    ...mapActions("mainStore", [
      "saveAnAppOnServer",
      "updateAnAppOnServer",
      "generateAPISecretKey",
      "keepAccessTokenReadyForApp",
      "fetchDIDsForAService",
      "fetchAppsListFromServer",
      "resolveDIDForAKycService",
      "fetchServicesList",
      "deleteAnAppOnServer"
    ]),
    // true: record exists, false: no record, null: could not tell (treated as "don't show the form")
    async fetchHasOnboardingRecord() {
      try {
        const onboardingData = await this.$store.dispatch('mainStore/checkIfAlreadyExistOnBoarding');
        this.onboardingStatus = ((onboardingData && onboardingData.onboardingStatus) || '').toUpperCase();
        return !!(onboardingData && onboardingData._id);
      } catch (e) {
        const message = (e && e.message) || String(e);
        if (/no onboarding detail found/i.test(message)) return false;
        console.error('Error checking onboarding record:', message);
        return null;
      }
    },
    goToOnboarding() {
       this.$router.push('/studio/onboarding');
    },
    async initializeStore() {
      try {
        if (this.userDetails) {
          this.isLoading = true;
          if(!this.getAppsWithKYCServices.length > 0) await this.fetchAppsListFromServer();
          if(!this.getAllServices.length > 0) await this.fetchServicesList();

          this.isLoading = false;
          return true;
        } else {
          throw new Error("No user details found in localStorage");
        }
      } catch (e) {
        // this.showIcon = false
        this.isLoading = false;

        if (
          e.message.includes("Unauthenticated") ||
          e.message.includes("Unauthorized")
        ) {
          // emit logout
          EventBus.$emit("logoutAll");
        }
        this.notifyErr(`Error:  ${e.message}`);


      }
    },



    ...mapMutations("playgroundStore", ["shiftContainer"]),

    domainFromOrigin(domain = this.appModel.domain) {
      try {
        const url = new URL(domain);
        return url.host;
      } catch (e) {
        return domain;
      }
    },

    async switchOrg(appId, serviceType = "SSI_API") {
      //
      this.setSelectedAppId(appId);
      switch (serviceType) {
        case "SSI_API": {
          this.$router.push({ name: "DIDs", params: { appId } });
          break;
        }
        case "CAVACH_API": {

          this.$router.push({
            name: "GettingStarted",
            params: { appId },
          });
          break;
        }
        default: {
          this.notifyErr("Dashboard is not available for this service");
        }
      }

      this.shiftContainer(false);
    },

    async deleteOrg() {
      try {
        if (this.appIdToGenerateSecret === "") {
          return this.notifyErr(messages.APPLICATION.ENTER_APP_ID);
        }

        if (this.appIdToGenerateSecret !== this.selectedAppId) {
          return this.notifyErr(messages.APPLICATION.VALID_ID);
        }
        this.$root.$emit("bv::hide::modal", "entity-delete-service-confirmation-popup");

        this.isLoading = true;
        const appId = this.selectedAppId;
        await this.deleteAnAppOnServer({ appId })
        this.isLoading = false

      } catch (e) {
        const error = e?.message || e
        if (error && error.includes('This service is linked with')) {
          this.linkedAppErrorMessage = error;
          this.$root.$emit("bv::show::modal", "entity-linked-service-detail-popup");
          this.isLoading = false
        } else {
          this.notifyErr(error);
          this.isLoading = false
        }
      }
    },
    closeLinkedServiceDetailPopup() {
      this.linkedAppErrorMessage = '';
      this.$root.$emit("bv::hide::modal", "entity-linked-service-detail-popup");
    },
    onServicesSelected() {

      if (this.selectedServicesInMultiSelect.length > 0) {
        // console.log("Added");
      }
    },
    async onSSIServiceChange(event) {
      const ssiServiceId = event.target.value;
      if (ssiServiceId) {
        this.associatedSSIServiceDIDs = [];
        this.didPageCursor = 1;
        await this.prepareDIDList(ssiServiceId);
      }
    },
    formattedAppName(appName) {
      if (appName == "" || appName == undefined) appName = "No app name";
      return this.truncate(appName, 25);
    },
    getProfileIcon(name) {
      return "https://api.dicebear.com/7.x/identicon/svg?seed=" + name;
    },
    onHfFlashClick() {
      this.apiKeySecret = "";
    },
    copyToClip(textToCopy, contentType) {
      if (textToCopy) {
        navigator.clipboard
          .writeText(textToCopy)
          .then(() => {
            this.notifySuccess(`${contentType} copied!`);
          })
          .catch((err) => {
            this.notifyErr("Error while copying", err);
          });
      }
    },
    canCreateService(serviceType) {
      if (this.aSuperAdminUser) return true;
      if (serviceType !== 'CAVACH_API') return false;
      return this.getAppsWithKYCServices.length < 1;
    },
    openSlider(selectedServiceType = "SSI_API") {
      if (!this.canCreateService(selectedServiceType)) {
        return this.notifyErr("You are not allowed to create this service");
      }
      this.edit = false;
      this.clearAll();
      this.$root.$emit("bv::toggle::collapse", "sidebar-right");
      this.selectedServiceId = selectedServiceType;
    },
    closeSlider() {
      this.$root.$emit("bv::toggle::collapse", "sidebar-right");
    },
    async editOrg(appId) {
      this.edit = true;
      this.$root.$emit("bv::toggle::collapse", "sidebar-right");
      const appModel = this.getAppByAppId(appId);

      //// commeting it for time being 
      if (appModel.services && appModel.services.length > 0) {
        this.selectedServiceId = appModel.services[0].id;
      }
      appModel.whitelistedCors = Array.isArray(appModel.whitelistedCors)
        ? appModel.whitelistedCors.map(v => normalizeCorsOrigin(v)).filter(Boolean)
        : [];
      appModel.whitelistedCors = [...new Set(appModel.whitelistedCors)];
      this.appModel = { ...appModel };
      this.selectedAssociatedSSIAppId = appModel.dependentServices[0];
      await this.prepareDIDList(this.selectedAssociatedSSIAppId);

      await this.resolveDidDoc(this.appModel.issuerDid)
    },
    validateFields() {
      const m = [];
      const isAppNameEmpty = isEmpty(this.appModel.appName);
      if (isAppNameEmpty) {
        m.push(messages.APPLICATION.INVALID_APP_NAME);
      }

      if (!isAppNameEmpty && this.appModel.appName.length < 5) {
        m.push(messages.APPLICATION.CHAR_LESS_APP_NAME);
      }

      if (!isAppNameEmpty && this.appModel.appName.length > 50) {
        m.push(messages.APPLICATION.CHAR_EXCEED_APP_NAME);
      }

      const isAppDescriptionEmpty = isEmpty(this.appModel.description);
      if (!isAppDescriptionEmpty && this.appModel.description.length < 20) {
        m.push(messages.APPLICATION.CHAR_LESS_APP_DES);
      }

      if (!isAppDescriptionEmpty && this.appModel.description.length > 100) {
        m.push(messages.APPLICATION.CHAR_EXCEED_APP_DES);
      }

      if (this.selectedServiceId === "CAVACH_API") {
        if (this.selectedAssociatedSSIAppId === "") {
          m.push(messages.APPLICATION.SSI_SERVICE_NOT_SELECTED);
        }
      }

      if (Array.isArray(this.appModel.whitelistedCors)) {
        for (const corsOrigin of this.appModel.whitelistedCors) {
          if (!isValidOrigin(corsOrigin)) {
            m.push(messages.APPLICATION.INVALID_CORS);
            break;
          }
        }
      } else if (this.appModel.whitelistedCors) {
        const newArray = this.appModel.whitelistedCors?.split(",").map((x) => x.trim()).filter((x) => x.length > 0);
        for (let i = 0; i < newArray.length; i++) {
           if (!isValidOrigin(newArray[i])) {
             m.push(messages.APPLICATION.INVALID_CORS);
             break;
           }
         }
      }
      if (!this.appModel.domain) {
        m.push(messages.APPLICATION.ENTER_DOMAIN_ORGIN);
      } else {
        try {
          let domain = this.appModel.domain?.trim();
          if (domain && !domain.startsWith("http://") && !domain.startsWith("https://")) {
            domain = `https://${domain}`;
          }
          const t = new URL(domain);
          if (!t.origin || t.host == "") {
            throw new Error();
          }
        } catch (e) {
          m.push(messages.APPLICATION.INVALID_DOMAIN_ORGIN);
        }
      }

      if (this.appModel.env == "prod") {
        if (!this.appModel.hasDomainVerified) {
          m.push(messages.APPLICATION.CANT_GO_PROD_BEFORE_DOMAIN_VERIFICATION);
        }

        if (!this.appModel.logoUrl) {
          m.push(messages.APPLICATION.CANT_GO_PROD_BEFORE_SETTING_LOGO);
        }
      }

      return {
        message: m,
      };
    },
    async createAnApp() {
      try {
        const errorMessages = this.validateFields();
        if (errorMessages && errorMessages.message.length > 0) {
          throw errorMessages;
        }

        this.isLoading = true;
        let whitelistCors = this.appModel.whitelistedCors || [];
        const cors = config?.studioServer?.WHITELIST_CORS?.split(",");

        cors.forEach((e) => {
          if (
            !whitelistCors.includes(e) &&
            !whitelistCors.includes(e + "/")
          ) {
            whitelistCors.push(e);
          }
        });
        const s = new Set(whitelistCors);
        if (whitelistCors.length !== s.size) {
          throw new Error(messages.APPLICATION.DUPLICATE_ORIGIN_VALUES);
        }

        const t = await this.saveAnAppOnServer({
          appName: this.appModel.appName,
          whitelistedCors: whitelistCors,
          description: this.appModel.description,
          logoUrl: this.appModel.logoUrl,
          serviceIds: [this.selectedServiceId],
          dependentServices: [this.selectedAssociatedSSIAppId],
          env: this.appModel.env,
          domain: this.appModel.domain,
          issuerDid: this.appModel.issuerDid,
          issuerVerificationMethodId: this.appModel.issuerVerificationMethodId,
          hasDomainVerified: this.appModel.hasDomainVerified,
        });

        if (t && t.apiSecretKey && t.tenantUrl) {
          if (this.selectedServiceId != config.SERVICE_TYPES.QUEST) {
            this.keepAccessTokenReadyForApp({
              serviceId: t.appId,
              grant_type: config.GRANT_TYPES_ENUM[t.services[0].id],
            });
          }
          this.apiKeySecret = t.apiSecretKey;
          this.appModel.tenantUrl = t.tenantUrl;
          // Object.assign(this.appModel, { ...t })
          // this.edit = true;
          this.closeSlider();
          this.$root.$emit("bv::show::modal", "entity-secretKey-popup");
          this.notifySuccess(messages.APPLICATION.APP_CREATE_SUCCESS);
        } else {
          throw new Error("App creation error: something went wrong");
        }
      } catch (e) {
        if (Array.isArray(e.message)) {
          e.message.forEach((m) => {
            this.notifyErr(m);
          });
        } else {
          this.notifyErr(e.message);
        }
      } finally {
        this.isLoading = false;
      }
    },
    async resolveDid(event) {

      const did = typeof event === 'string' ? event : event?.target?.value;
      return this.resolveDidDoc(did)


    },

    async resolveDidDoc(did) {
      try {

        const ssiSserviceId = this.selectedAssociatedSSIAppId


        if (ssiSserviceId) {
          const associatedSSIService = this.getAppsWithSSIServices.find(
            (x) => x.appId === ssiSserviceId
          );
          if (associatedSSIService) {
            const servicePages = this.didListsByService?.[String(ssiSserviceId)] || {};
            const cachedDID = Object.values(servicePages).flat().find(item => item.did === did && item.didDocument?.verificationMethod);
            if (cachedDID) {
              this.issuerVerificationMethodIds = cachedDID.didDocument.verificationMethod.filter(Boolean);
              return;
            }
            const payload = {
              tenantUrl: associatedSSIService.tenantUrl,
              accessToken: associatedSSIService.access_token,
              serviceId: associatedSSIService.appId,
              did
            };
            this.isLoading = true;
            const didDocument = await this.resolveDIDForAKycService(payload);
            this.issuerVerificationMethodIds = didDocument.verificationMethod.filter(vm => {
              return vm
            })

            this.isLoading = false;
          }
        }
      } catch (e) {
        this.isLoading = false
        this.notifyErr(e.message);

      }

    },
    async prepareDIDList(ssiSserviceId) {
      try {
        if (ssiSserviceId) {
          const associatedSSIService = this.getAppsWithSSIServices.find(
            (x) => x.appId === ssiSserviceId
          );
          if (associatedSSIService) {
            const payload = {
              tenantUrl: associatedSSIService.tenantUrl,
              accessToken: associatedSSIService.access_token,
              serviceId: associatedSSIService.appId,
              page: 1,
              limit: this.didPageLimit,
              useCache: true
            };
            this.isLoading = true;
            this.selectedAssociatedSSIAppId = ssiSserviceId;
            const firstPageDIDs = await this.fetchDIDsForAService(payload);
            this.associatedSSIServiceDIDs = firstPageDIDs;
            this.didPageCursor = Math.max(1, Math.ceil(firstPageDIDs.length / this.didPageLimit));
            this.isLoading = false;
          }
        }
      } catch (e) {
        this.isLoading = false;

        this.notifyErr(e.message);
      }
    },

    async loadMoreDIDs() {
      if (this.isLoadingDIDPage || this.associatedSSIServiceDIDs.length >= this.selectedDIDTotalCount) return;
      const serviceId = this.selectedAssociatedSSIAppId || this.appModel?.dependentServices?.[0];
      const service = this.getAppsWithSSIServices.find(item => item.appId === serviceId);
      if (!service) return;
      this.isLoadingDIDPage = true;
      const nextPage = this.didPageCursor + 1;
      try {
        const dids = await this.fetchDIDsForAService({
          tenantUrl: service.tenantUrl,
          accessToken: service.access_token,
          serviceId: service.appId,
          page: nextPage,
          limit: this.didPageLimit,
          useCache: true
        });
        this.associatedSSIServiceDIDs = [...new Set([...this.associatedSSIServiceDIDs, ...dids])];
        this.didPageCursor = nextPage;
      } catch (error) {
        this.notifyErr(error.message);
      } finally {
        this.isLoadingDIDPage = false;
      }
    },

    async verifyDomainOpenPopup(app) {
      // Make API call to retrive all DIDs for this SSI service..
      // Add them the select dropdown list
      // getAppsWithSSIServices
      this.appModel = { ...app };
      const ssiSserviceId = app.dependentServices[0];
      this.selectedAssociatedSSIAppId = ssiSserviceId;
      this.associatedSSIServiceDIDs = [];
      this.didPageCursor = 1;

      await this.prepareDIDList(ssiSserviceId);
      this.$root.$emit("bv::show::modal", "domain-verificaiton-popup");
    },

    closeDomainPopup() {
      this.$root.$emit("bv::hide::modal", "domain-verificaiton-popup");
    },

    async verifyDNS01() {
      try {
        if (!this.appModel.domain) {
          throw new Error("Please enter a domain");
        }

        if (!this.txtRecord) {
          throw new Error("Please select a DID");
        }

        if (
          this.appModel.domain.includes("localhost") ||
          this.appModel.domain.includes("127.0.0.1")
        ) {
          throw new Error("Domain can not be localhost or 127.0.0.1");
        }

        this.isLoading = true;
        const domainLinkage = new DomainLinkage(this.appModel.domain);
        const txtRecord = await domainLinkage.verifyDnsTxtRecord(
          this.appModel.domain.includes("http")
            ? this.appModel.domain
            : new URL("https://" + this.appModel.domain),
          this.txtRecord
        );

        if (txtRecord && txtRecord.error) {
          throw new Error(
            txtRecord.error?.message +
            ". If you have already added then it may take a while to complete. Please try again in sometime."
          );
        }

        if (txtRecord && txtRecord.verified) {
          this.notifySuccess("Domain verified successfully");
          this.notifySuccess("Proceeing to update the service");
          this.appModel.hasDomainVerified = true;
          await this.updateAnAppAPIServer("domainUpdate");
        }
        this.isLoading = false;
      } catch (e) {
        console.error(e);
        this.isLoading = false;
        this.notifyErr(e.message);
      }
    },
    async updateAnAppAPIServer(type) {
      try {
        const errorMessages = this.validateFields();
        if (errorMessages && errorMessages.message.length > 0) {
          throw errorMessages;
        }

        this.isLoading = true;
        let whitelistCors = this.appModel.whitelistedCors || [];
        const cors = config?.studioServer?.WHITELIST_CORS?.split(",");

        cors.forEach((e) => {
          if (
            !whitelistCors.includes(e) &&
            !whitelistCors.includes(e + "/")
          ) {
            whitelistCors.push(e);
          }
        });

        const s = new Set(whitelistCors);
        if (whitelistCors.length !== s.size) {
          throw new Error(messages.APPLICATION.DUPLICATE_ORIGIN_VALUES);
        }
        const t = await this.updateAnAppOnServer({
          appId: this.appModel.appId,
          appName: this.appModel.appName,
          whitelistedCors: whitelistCors,
          description: this.appModel.description,
          logoUrl: this.appModel.logoUrl,
          env: this.appModel.env,
          domain: this.appModel.domain,
          issuerDid: this.appModel.issuerDid, // on this did linkedDomain credential will be issued
          issuerVerificationMethodId: this.appModel.issuerVerificationMethodId,
          hasDomainVerified: this.appModel.hasDomainVerified,
          dependentServices: [this.selectedAssociatedSSIAppId],
        });
        if (t) {
          if (type == "domainUpdate") {
            this.closeDomainPopup();
          } else {
            this.closeSlider();
          }
          this.clearAll();

          this.notifySuccess(messages.APPLICATION.APP_UPDATE_SUCCESS);
          this.isLoading = true;
        } else {
          throw new Error("Something went wrong");
        }
      } catch (e) {
        if (Array.isArray(e.message)) {
          e.message.forEach((m) => {
            this.notifyErr(m);
          });
          return;
        }
        this.isLoading = true;

        this.notifyErr(e.message);
      } finally {
        this.isLoading = false;
      }
    },
    openSecretkeyPopUp(appId) {
      this.appIdToGenerateSecret = "";
      this.apiKeySecret = "";
      this.selectedAppId = appId;
      this.$root.$emit("bv::show::modal", "entity-secret-confirmation-popup");
    },
    openDeleteServicePopUp(appId) {
      this.appIdToGenerateSecret = "";
      this.apiKeySecret = "";
      this.selectedAppId = appId;
      this.$root.$emit("bv::show::modal", "entity-delete-service-confirmation-popup");
    },

    // openOnChainDeployPopup(appId) {
    //   console.log('Inside openOnChainDeployPopup() appId' + appId)
    //   this.$root.$emit("bv::show::modal", "onchain-kyc-deploy");
    // },
    async reGenerateSecretKey() {
      if (this.appIdToGenerateSecret === "") {
        return this.notifyErr(messages.APPLICATION.ENTER_APP_ID);
      }

      if (this.appIdToGenerateSecret !== this.selectedAppId) {
        return this.notifyErr(messages.APPLICATION.VALID_ID);
      }
      this.$root.$emit("bv::hide::modal", "entity-secret-confirmation-popup");
      try {
        const appId = this.selectedAppId;
        this.isLoading = true;
        const resp = await this.generateAPISecretKey({ appId });
        if (resp) {
          this.apiKeySecret = resp.apiSecretKey;
          this.$root.$emit("bv::show::modal", "entity-secretKey-popup");
          this.notifySuccess(messages.APPLICATION.APP_NEW_SECRET_KEY_SUCCESS);
        } else {
          throw new Error("Something went wrong");
        }
      } catch (e) {
        if (Array.isArray(e.message)) {
          e.message.forEach((m) => {
            this.notifyErr(m);
          });
          return;
        }
        this.notifyErr(e.message);
      } finally {
        this.isLoading = false;
      }
    },
    clearAll() {
      this.appModel = {
        appId: "",
        appName: "",
        apiKeySecret: "",
        tenantUrl: "",
        walletAddress: "",
        edvId: "",
        logoUrl: "",
        services: [],
        dependentServices: [],
        env: "dev",
        issuerDid: null,
        issuerVerificationMethodId: null,
        domain: "",
        hasDomainVerified: false,
        domainLinkageCredentialString: "",
        whitelistedCors: [],
      };
      this.selectedAssociatedSSIAppId = "";
      this.domain = "";
      this.associatedSSIServiceDIDs = [];
      this.issuerVerificationMethodIds = [];
    },
  },
  beforeDestroy() {
    this.setMainSideNavBar(true);
  },
  mixins: [UtilsMixin],
};
</script>
