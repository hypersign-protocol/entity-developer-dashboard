<style scoped>
.container {
  width: 80vw;
}

.UI--c-kbgiPT-iehgGlf-css {
  background-color: #9cb5f9;
}

.step-notStarted {
  background-color: #afb8cc;
}

.step-finished {
  background-color: #9cb5f9;
}


.UI--c-dhzjXW-iexswVt-css {
  align-items: center;
  justify-content: center;
}

.UI--c-kbgiPT-bUORwj-isFirst-true {
  padding: 0px 0.4rem 0px 0px;
  clip-path: polygon(75% 0%, 100% 50%, 75% 100%, 0% 100%, 0% 100%, 0% 0%);
}

.UI--c-kbgiPT {
  height: 100%;
  width: 4.8rem;
  clip-path: polygon(75% 0%, 100% 50%, 75% 100%, 0% 100%, 25% 50%, 0% 0%);
  margin-left: -0.9rem;
  padding: 0px 0.4rem 0px 0.8rem;
}

.UI--c-dhzjXW {
  display: flex;
}

.stepSpan {
  cursor: pointer;
  margin: 3px;
  padding: 0px;
  border: 0px;
  font: inherit;
  vertical-align: baseline;
  float: left
}

.step {
  height: 32px;
  width: 50px;
}

.card-header {
  background: aliceblue;
  padding: 0px;
}


.goschema {
  color: #339af0;
}

.goschema:hover {
  text-decoration: underline;
  cursor: pointer;
}

.far {
  color: gray;
  font-size: 1.5em;
  display: inline;
  cursor: pointer;
}

.datetime-picker {
  background-color: #fff;
  background-clip: content-box;
  border: 1px solid #ced4da;
  border-radius: 0.25rem;
  padding: 0.375rem 0.75rem;
}

.linkdiv {
  background-clip: content-box;
  background-color: rgba(173, 232, 255, .5607843137254902);
  border-radius: 0.25rem;
  height: 50px;
  text-align: left;
}

h5 {
  width: 100%;
  text-align: center;
  border-bottom: 1px solid #80808045;
  line-height: 0.1em;
  margin: 10px 0 20px;
}

h5 span {
  background: #fff;
  padding: 0 10px;
}

.scrollit {
  overflow: hidden;
  max-height: 600px;
}

.scrollit:hover {
  overflow-y: auto;
}
</style>
<template>
  <div :class="isContainerShift ? 'homeShift' : 'home'">
    <loadIng :active.sync="isLoading" :can-cancel="true" :is-full-page="fullPage"></loadIng>
    <AccessDenied v-if="accessDenied" />
    <div v-if="!accessDenied" class="">
      <div class="" style="text-align: left">
        <!-- <Info :message="description" /> -->
        <div class="form-group" style="display:flex">
          <h3 v-if="didList.length > 0" style="text-align: left;">
            Decentralised Identifier</h3>
          <h3 v-else style="text-align: left;">Create your first decentralised identifier!</h3>
          <hf-buttons name="Create" iconClass="fa fa-plus" style="text-align: right;" class="ml-auto"
            @executeAction="createDid()"></hf-buttons>
        </div>
        <StudioSideBar :title="isEditing ? 'Edit DID' : 'Create DID'">
          <div class="container" style="width: 100%;">
            <div class="form-group">
              <tool-tip infoMessage="Enter name of DID"></tool-tip>
              <label for="schemaName"><strong>Name<span style="color: red">*</span>:</strong></label>
              <input type="text" class="form-control" id="schemaName" v-model="didName"
                aria-describedby="schemaNameHelp" placeholder="Enter a name for this did">
            </div>

            <!-- <div class="form-group">
              <tool-tip infoMessage="Select a DID method namespace"></tool-tip>
              <label for="schemaName"><strong>Namespace<span style="color: red">*</span>:</strong></label>
              <hf-select-drop-down :options="namespaceOptions"
                @selected="e => (did.namespace = e)" :disabled="isEditing"></hf-select-drop-down>
            </div> -->

            <div class="form-group">
              <tool-tip infoMessage="Method specific id for a did"></tool-tip>
              <label for="schemaName"><strong>Method Specific Id<span style="color: red">*</span>:</strong></label>
              <div class="input-group">
                <input type="text" class="form-control" id="schemaName" v-model="did.methodSpecificId" :disabled="isEditing"
                  aria-describedby="schemaNameHelp" placeholder="Enter or create a method specific id">
                <div class="input-group-append">
                  <button class="input-group-text btn btn-secondary" id="basic-addon1"
                    @click="generateRandomMethodSepcificId" :disabled="isEditing" >Generate</button>
                </div>
              </div>
            </div>
            <div class="">
              <tool-tip infoMessage="Select one or more key type"></tool-tip>
              <label for="didKeyTypes"><strong>Key Type<span
                    style="color: red">*</span>:</strong></label>
                <hf-select multiple
                  id="didKeyTypes"
                  v-model="selectedKeyTypes"
                  :options="keyTypeOptions"
                  :searchable="false"
                  placeholder="Select key types"
                  :disabled="isEditing"
                />
            </div>
            <div class="">
              <tool-tip infoMessage="Select one or more verification relationships"></tool-tip>
              <label for="didVerificationRelationships"><strong>Verification Relationships<span
                    style="color: red">*</span>:</strong></label>
                <hf-select multiple
                  id="didVerificationRelationships"
                  v-model="selectedVerificationRelationships"
                  :options="verificationRelationshipsOptions"
                  :searchable="false"
                  placeholder="Select verification relationships"
                  :disabled="isEditing"
                />
            </div>
            <div class="">
              <v-checkbox
                v-model="shouldRegister"
                label="Register DID on the blockchain?"
               :disabled="isEditing && shouldRegister"
              ></v-checkbox>
            </div>

            <div class="form-group row ">
              <div class="col-md-12">
                <hf-buttons :name="isEditing ? 'Update' : 'Save'"  @executeAction="isEditing ? updateDID(): createDID()"></hf-buttons>
              </div>
            </div>
          </div>
        </StudioSideBar>
      </div>
    </div>
    <div class="scrollit" v-if="!accessDenied && didList.length > 0">
      <div class="">
        <table class="table table-hover event-card">
          <thead class="thead-light">
            <tr>
              <!-- <th></th> -->
              <th class="sticky-header">DID Id</th>
              <th class="sticky-header">Name</th>
              <th class="sticky-header">Associated Key Type(s)</th>
              <th class="sticky-header">Status</th>
              <th class="sticky-header"></th>
              <!-- <th class="sticky-header">Action</th> -->
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in visibleDIDList" :key="row.did">

              <!-- <td>
                <span class="fa-stack fa-sm" v-if="checkIfDomainIsVerified(row.didDocument)" style="font-size:8px">
                  <i class="fa fa-certificate fa-stack-2x" aria-hidden="true" style="color:#651d65"></i>
                  <i class="fa fa-check fa-stack-1x fa-inverse" aria-hidden="true"></i>
                </span>
              </td> -->
              <td @click="copyToClip(row.did, 'DID')" style="cursor: pointer;">{{ row.did }}</td>
              <td>{{ row.name }}</td>
              <td>
                <div>
                  <span style="float:left" class="badge badge-info"
                    v-for="eachKey in row?.didDocument?.verificationMethod" v-bind:key="eachKey.id">
                    {{ eachKey.type }}

                  </span>
                </div>
              </td>
              <td >
                <span v-if="row.status == 'Registered'" class="badge badge-pill badge-success"><i class="fa fa-check" aria-hidden="true"></i>
                  Registered</span>
                <span v-else-if="row.status == 'Created'" class="badge badge-pill badge-warning"><i class="fa fa-cog" aria-hidden="true"></i>
                  Created</span>
                <span v-else>
                  <wait-spinner></wait-spinner>
                </span>
              </td>
               <!-- <td>
                <span><i class="fa fa-eye" aria-hidden="true"></i></span>

                <span v-if="!checkIfDomainIsVerified(row.didDocument)" @click="linkDomain(row)" class="ml-2"
                  style="cursor:grab"><i class="fa fa-link"></i></span>
              </td> -->
              <td>
                <span><i class="fas fa-pencil-alt mt-1" aria-hidden="true" @click="editDid(row.did)" title="Click to update the did name" style="cursor: pointer"></i></span>
              </td> 
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="row mt-2" v-if="didTotalCount > didPageLimit">
      <div class="col-md-12 d-flex justify-content-center align-items-center">
        <PagiNation :pagesCount="Math.ceil(didTotalCount / didPageLimit)" @event-page-number="loadDIDPage" />
      </div>
    </div>


    <hf-pop-up id="link-domain" Header="Link a domain with DID">


      <div class="form-group">
        <label for="schemaName"><strong>Domain Name<span style="color: red">*</span></strong>:</label>
        <div class="input-group">
          <input type="text" class="form-control" id="schemaName" v-model="domain" aria-describedby="schemaNameHelp"
            placeholder="Enter Your Domain Name (e.g https://example.com)">
        </div>
      </div>

      <div class="form-group" v-if="domain != ''">
        <label for="schemaName"><strong>TXT Record</strong>:</label>
        <div class="input-group">
          <input type="text" class="form-control" :value="domainDidLinkTxtRecordText" disabled>
          <div class="input-group-append">
            <button class="input-group-text btn btn-secondary" id="basic-addon1"
              @click="copyToClip(domainDidLinkTxtRecordText, 'TXT Record')"><i class="fa fa-clone"
                aria-hidden="true"></i></button>
          </div>
        </div>
        <small style="color:grey">Please add the TXT record in your DNS for DNS-01 validation</small>
      </div>
      <div class="form-group">
        <label for="orgDid"><strong>Logo</strong> (optional): </label>
        <LogoUploader v-model="domainLogoUrl"></LogoUploader>
      </div>

      <div class="text-center mt-3">
        <!-- <hf-buttons :name="verifyButtonText" class="btn btn-primary text-center"
              @executeAction="verifyDNS01AndUpdateDID()">
            </hf-buttons> -->
        <button @click="verifyDNS01AndUpdateDID()" class="btn btn-primary">{{ verifyButtonText }}</button>
      </div>
    </hf-pop-up>
  </div>
</template>

<script>
import UtilsMixin from '../../mixins/utils';
import HfPopUp from "../../components/element/hfPopup.vue";
import StudioSideBar from "../../components/element/StudioSideBar.vue";
import HfButtons from "../../components/element/HfButtons.vue"
import HfSelect from "../../components/element/HfSelect.vue"
import ToolTip from "../../components/element/ToolTip.vue"
import { Ed25519VerificationKey2020 } from '@digitalbazaar/ed25519-verification-key-2020'
import DomainLinkage from '@hypersign-protocol/domain-linkage-verifier'
import { mapState, mapGetters, mapActions, mapMutations } from "vuex";
import LogoUploader from '../../components/element/LogoUploader.vue';
import AccessDenied from '../AccessDenied.vue';
import PagiNation from '../../components/Pagination.vue';
import { isAccessDeniedError } from '../../utils/accessDenied';
export default {
  name: "DIDs",
  components: { HfPopUp, StudioSideBar, HfButtons, HfSelect, ToolTip, LogoUploader, AccessDenied, PagiNation },
  watch: {
  selectedDid: {
    handler(newValue) {
      if (newValue) {
         this.did.options.name = newValue.name || "";
         this.shouldRegister = (newValue.status === 'Registered');
         this.did.methodSpecificId = this.getMethodSpecificId(newValue);
      }
    },
    immediate: true 
  }

},
  computed: {
    ...mapGetters('mainStore', ['sessionList', 'getSelectedService']),
    ...mapState({
      didList: state => state.mainStore.didList,
      didPaginationByService: state => state.mainStore.didPaginationByService,
      containerShift: state => state.playgroundStore.containerShift,
    }),
    isContainerShift() {
      return this.containerShift
    },
    didTotalCount() {
      const key = String(this.getSelectedService?.appId || this.getSelectedService?.tenantUrl || '');
      return this.didPaginationByService[key]?.totalCount || 0;
    },
    visibleDIDList() {
      const start = (this.didPage - 1) * this.didPageLimit;
      return this.didList.slice(start, start + this.didPageLimit);
    },
    domainDidLinkTxtRecordText() {
      return `hypersign-link-domain.did=${this.domainDID}`
    },
    didName:{
      get(){
        return this.did.options.name;
      },
      set(value){
        this.did.options.name= value;
      }
    }
  },
  data() {
    return {
       selectedKeyTypes: ['Ed25519VerificationKey2020'],
       shouldRegister: false,
       isEditing: false,
       selectedDid: null,
      verifyButtonText: 'Verify',
      authToken: localStorage.getItem('authToken'),
      user: {},
      fullPage: true,
      isLoading: false,
      didPageLimit: 10,
      didPage: 1,
      accessDenied: false,
      accessDeniedMsg: '',
      viewDidDocument: "",
      namespaceOptions: [
        { text: "Select a DID method namespace", value: null },
        { text: "testnet", value: "testnet", selected: true },
      ],
      keyTypeOptions: ['Ed25519VerificationKey2020','BabyJubJubKey2021'],
      // keyTypeOptions: [
      //   { text: "Select KeyType", value: null },
      //   { text: "Ed25519VerificationKey2020", value: "Ed25519VerificationKey2020", selected: true },
      //   // { text: "EcdsaSecp256k1RecoveryMethod2020", value: "EcdsaSecp256k1RecoveryMethod2020" },
      //   { text: "BabyJubJubKey2021", value: "BabyJubJubKey2021" },
      // ],
      selectedVerificationRelationships: ['assertionMethod', 'authentication'],
      verificationRelationshipsOptions: ['assertionMethod', 'authentication'],
      // verificationRelationshipsOptions: [
      //   { text: "Select Verification Relationship", value: null },
      //   { text: "assertionMethod", value: "assertionMethod" },
      //   { text: "authentication", value: "authentication" },
      // ],
      domain: "",
      domainLogoUrl: "",
      domainDID: "",
      domainDIDDocument: {},
      did: {
        name: "",
        namespace: "",
        methodSpecificId: "",
        options: {
          keyType: [],
          chainId: "",
          publicKey: "",
          walletAddress: "",
          verificationRelationships: [
            { text: "assertionMethod", value: "assertionMethod" },
            { text: "authentication", value: "authentication" },
          ],
          name: ""
        }
      },
    }
  },
  async created() {
    try {
      const usrStr = localStorage.getItem("user");
      this.user = JSON.parse(usrStr);
      this.updateSideNavStatus(true)

      // appId
      this.isLoading = true
      await this.fetchDIDsForAService({ page: 1, limit: this.didPageLimit, resolve: true })
      this.isLoading = false
    } catch (e) {
      this.isLoading = false
      this.handleApiError(e, 'GET')
    }
  },
  beforeRouteEnter(to, from, next) {
    next((vm) => {
      vm.prevRoute = from;
    });
  },
  methods: {
    ...mapActions('mainStore', ['fetchDIDsForAService', 'createDIDsForAService','checkBlockchainStatusOfSSI', 'registerDIDsForAService', 'updateDIDsForAService']),
    ...mapMutations('playgroundStore', ['updateSideNavStatus', 'shiftContainer']),
    ...mapMutations('mainStore', ['updateADID']),

    handleApiError(error, method = 'GET') {
      const message = error?.message || 'Something went wrong';
      if (method.toUpperCase() === 'GET' && isAccessDeniedError(error)) {
        this.accessDenied = true;
        this.accessDeniedMsg = message;
        return;
      }

      this.notifyErr(message);
    },
    async loadDIDPage(page) {
      this.didPage = page;
      this.isLoading = true;
      try {
        await this.fetchDIDsForAService({ page, limit: this.didPageLimit, resolve: true });
      } catch (e) {
        this.handleApiError(e, 'GET');
      } finally {
        this.isLoading = false;
      }
    },

    linkDomain(row) {
      // remove this once this feature is complete
      this.notifyErr("Feature coming soon");

      this.domainDID = row.did;
      this.domainDIDDocument = row.didDocument
      // this.$root.$emit("bv::show::modal", "link-domain");
    },
    updateKeyTypeValues(selectedItems) {
    if (selectedItems && selectedItems.length > 0) {
       this.did.options.keyType = selectedItems.map(item => item.value);
    } else {
      this.did.options.keyType = [];
    }
  },

    // checkIfDomainIsVerified(didDocument) {
    //   if (didDocument && Object.keys(didDocument).length > 0) {
    //     if (didDocument.service && didDocument.service.length > 0) {
    //       const linkedDomainServices = didDocument.service.filter(service => service.type == "LinkedDomains")
    //       if (linkedDomainServices.length > 0) {
    //         return true
    //       }
    //     } else {
    //       return false;
    //     }
    //   } else {
    //     return false;
    //   }
    // },
    async verifyDNS01AndUpdateDID() {
      try {
        this.isLoading = true;
        // TODO
        // Step 1: DNS01 validation
        this.verifyButtonText = 'Verify DNS01...'
        const domainLinkage = new DomainLinkage(this.domain)
        const params = {
          domain: this.domain.includes('http') ? this.domain : new URL('https://' + this.domain),
          txtRecord: "google-site-verification=sDjFsne7lhpJSjnq86xe-SakwbtwdqhRjJ1fCHcTP2E"//this.domainDidLinkTxtRecordText
        }
        const dns01Result = await domainLinkage.verifyDnsTxtRecord(params.domain, params.txtRecord)
        if (dns01Result && dns01Result.verified) {
          // 
          this.verifyButtonText = 'DNS01 verified'

          this.verifyButtonText = 'Updating DID...'

          // Step 2: Update the DID
          if (Object.keys(this.domainDIDDocument).length > 0) {
            if (this.domainDIDDocument.service) {
              this.domainDIDDocument.service.push({
                id: this.domainDID + "#linkedDomain",
                type: "LinkedDomains",
                serviceEndpoint: this.domain
              })

              if (this.domainLogoUrl != "") {
                // TODO: validate if its a valid URL
                // this.domainDIDDocument.service.push({
                //   id: this.domainDID+"#logo",
                //   type: "Image",
                //   serviceEndpoint: this.domainLogoUrl
                // })
              }

              const payload = {
                didDocument: this.domainDIDDocument,
                verificationMethodId: this.domainDIDDocument.verificationMethod[0].id,
                deactivate: false
              }

              await this.updateDIDsForAService(payload)

              // TODO: update the UI  to looks like user have verifed his domain
            } else {
              // console.log('this.domainDIDDocument.service is null or empty')
            }
          } else {
            // console.log('domainDIDDocument is null or empty')
          }
        } else {
          throw new Error('Could not verify your DNS, if you have already added TXT record, try after sometime')
        }
        this.isLoading = false;



      } catch (e) {
        console.error(e.message)
        this.isLoading = false;
        this.verifyButtonText = "Verify"
        this.handleApiError(e, 'PATCH')
      }



    },

    async viewSessionDetails(sessionId) {
      this.$router.push({ name: "sessionDetails", params: { appId: this.$route.params.appId, sessionId } });
      this.shiftContainer(false);
    },


    onNameSpaceSelect(value) {
      console.log(value);
    },

    async registerDidDoc(didDocument, verificationMethodId) {
      try {
        this.isLoading = true;
        await this.registerDIDsForAService({
          didDocument, verificationMethodId
        })
        this.isLoading = false;
      } catch (e) {
        console.error(e)
        this.isLoading = false;
        this.handleApiError(e, 'POST')
      }
    },

    onInputTag() {
      // console.log('onInputTag ()  got called')
      // if(this.selectedSchemIdsInMultiSelect.length > 0){
      //   console.log('Inside if mapping');  
      //   this.presentationTemplate.schemaId = this.selectedSchemIdsInMultiSelect.map(x => x.value)
      // } else {
      //   this.presentationTemplate.schemaId = []; 
      // }
    },
    editDid(didDocId) {
        this.isEditing = true;
        this.selectedDid = this.didList.find(didDoc => didDoc.did === didDocId);
          if (this.selectedDid) {
            this.did.options.name = this.selectedDid.name || "",
            this.did.namespace= '',
            this.did.methodSpecificId = this.getMethodSpecificId(this.selectedDid),
            this.selectedKeyTypes= this.selectedDid?.didDocument?.verificationMethod?.map((vm)=>vm.type) || []
          }
        this.openSlider();
    },
    createDid(){
      this.isEditing= false;
      this.openSlider()
    },
  openSlider() {
   if (!this.isEditing) { 
      this.counter = 0;
      this.clearAll();
      this.generateRandomMethodSepcificId();
    }
  this.$root.$emit("bv::toggle::collapse", "sidebar-right");
},
    clearAll() {
      this.visible = false
      this.selectedKeyTypes= ['Ed25519VerificationKey2020']
      this.did = {
        name: "",
        namespace: "",
        methodSpecificId: "",
        options: {
          keyType: [],
          chainId: "",
          publicKey: "",
          walletAddress: "",
          verificationRelationships: [
            { text: "assertionMethod", value: "assertionMethod" },
            { text: "authentication", value: "authentication" },
          ],
          name: ""
        }
      },
      this.shouldRegister = false
      this.attributes = [],
      this.isEditing= false,
      this.selectedDid= null
    },

    async createDID() {
      try {

        this.isLoading = true;
        delete this.did.name
        if (this.did.options.publicKey == "") {
          delete this.did.options.publicKey
        }

        if (this.did.options.walletAddress == "") {
          delete this.did.options.walletAddress
        }

        if (this.did.methodSpecificId == "") {
          delete this.did.methodSpecificId
        }

        if (this.did.options.chainId == "") {
          delete this.did.options.chainId
        }

        this.did.options.keyType = this.selectedKeyTypes
        this.did.options.verificationRelationships = this.selectedVerificationRelationships
         

        // this.did.options.verificationRelationships = this.did.options.verificationRelationships.map(x => x.value)
        // console.log(JSON.stringify(this.did))
        const json = await this.createDIDsForAService(this.did)
        
        this.notifySuccess('DID created successfully')
        
        if(this.shouldRegister == true){
          this.notifySuccess('Proceeding to register the DID...')
          const verificationMethodIds = json.metaData.didDocument.verificationMethod || [];
          const signInfos = verificationMethodIds.map((vm) => ({
            verification_method_id: vm.id,
          }));
          const payload = {
              didDocument: json.metaData.didDocument,
              signInfos
          }
          this.registerDIDsForAService(payload).then((registerAsyncResponse) => {
            if(registerAsyncResponse && registerAsyncResponse.did){
              this.updateADID({
                did: registerAsyncResponse.did,
                status: 'Please wait..',
              })
              this.checkRegistrationStatus(registerAsyncResponse.did)
            } else {
              console.warn('registerAsyncResponse.did is undefined')
            }
          }).catch((error) => {
            console.error(' Failed to register DID on the blockchain ' + error.message)
            this.handleApiError(error, 'POST')
          })  
        }
        this.isLoading = false;
        this.openSlider();
      } catch (e) {
        console.error(e.message)
        this.isLoading = false
        this.handleApiError(e, 'POST')
      }
    },
    async updateDID(){
      try{
      this.isLoading= true
      if(!this.did.options.name && !this.shouldRegister){
        this.notifyErr('Please pass name or tick the checkbox to register the did')
        this.isLoading = false;
        return;
      }
      const payload={
        did: this.selectedDid.did,
        name:this.did.options.name
      }
      if(this.did.options.name){
        await this.updateDIDsForAService(payload)
      }
        if(this.shouldRegister && this.selectedDid.status!=='Registered'){
          this.notifySuccess('Proceeding to register the DID...')
          const verificationMethodIds = this.selectedDid?.didDocument?.verificationMethod||[];
          const signInfos = verificationMethodIds.map((vm) => ({
            verification_method_id: vm.id,
          }));
          const payload = {
              didDocument: this.selectedDid.didDocument,
              signInfos
          }
          this.registerDIDsForAService(payload).then((registerAsyncResponse) => {
            if(registerAsyncResponse){
              this.updateADID({
                did: registerAsyncResponse.did,
                status: 'Please wait..',
              })
              this.checkRegistrationStatus(registerAsyncResponse.did)
            }
          }).catch((error) => {
            console.error(' Failed to register DID on the blockchain ' + error.message)
            this.handleApiError(error, 'POST')
          })  
        }
        this.notifySuccess('DID updated successfully')
        this.isLoading = false;
        this.clearAll();
        this.$root.$emit("bv::toggle::collapse", "sidebar-right");
      }catch(e){
       this.isLoading = false
        this.handleApiError(e, 'PATCH')
      }
    },
    async checkRegistrationStatus(id_to_check_status){
      try{
        const maxrtries = 6 // after 30 sec abort            
        const interval = 5
        let i = 0
        const statusCheckInterval = setInterval(async () => {
          try {
            //this.notifySuccess('Please wait, checking status of registration from blockchain...')
            i = i + 1;
            const response = await this.checkBlockchainStatusOfSSI(id_to_check_status)
            if(response && response.data && response.data.length > 0 && response.data[0]){
              if(response.data[0].status == 0){
                this.notifySuccess('DID successfully registerd on the blockchain, txHash: '+ response.data[0].txnHash)
                this.updateADID({
                  did: id_to_check_status,
                  status: 'Registered',
                })
                clearInterval(statusCheckInterval)
              } else {
                this.notifyErr('Sorry we could not register your DID, txHash: '+ response.data[0].txnHash)
              }
            }
            if(i == maxrtries){
              this.notifyErr('All atempts failed to check the status on blockchain. Please check it manually')
              clearInterval(statusCheckInterval)
            }
          } catch (e) {
            clearInterval(statusCheckInterval)
            this.handleApiError(e, 'GET')
          }
        }, interval * 1000)
      }catch(e){
        console.error(e.message)
        this.handleApiError(e, 'GET')
      }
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

    // Only the public key is used, as a unique id (z6Mk...). The DID's actual keys are created by the backend.
    async generateRandomMethodSepcificId() {
      try {
        const { publicKeyMultibase } = await Ed25519VerificationKey2020.generate()
        if (!this.isEditing) {
          this.did.methodSpecificId = publicKeyMultibase
        }
      } catch (e) {
        this.notifyErr('Could not generate a method specific id')
      }
    },
    getMethodSpecificId(didDoc) {
      const did = didDoc?.didDocument?.id || didDoc.did;
      const didWithoutFragment = did.split("#")[0];
      const didParts = didWithoutFragment.split(":");
      if (didParts.length > 3) {
        return didParts.slice(3).join(":");
      }

      if (didParts.length > 2) {
        return didParts.slice(2).join(":");
      }

      return "";
    }
   },
  mixins: [UtilsMixin],

};
</script>
