// import { useEffect, useRef } from "react";
// import { generateCode } from "./generateCode";
// import SettingsDialog from "./components/settings/SettingsDialog";
// import { AppState, CodeGenerationParams, EditorTheme, Settings } from "./types";
// import { IS_RUNNING_ON_CLOUD } from "./config";
// import { PicoBadge } from "./components/messages/PicoBadge";
// import { OnboardingNote } from "./components/messages/OnboardingNote";
// import { usePersistedState } from "./hooks/usePersistedState";
// import TermsOfServiceDialog from "./components/TermsOfServiceDialog";
// import { USER_CLOSE_WEB_SOCKET_CODE } from "./constants";
// import { extractHistory } from "./components/history/utils";
// import toast from "react-hot-toast";
// import { Stack } from "./lib/stacks";
// import { CodeGenerationModel } from "./lib/models";
// import useBrowserTabIndicator from "./hooks/useBrowserTabIndicator";
// // import TipLink from "./components/messages/TipLink";
// import { useAppStore } from "./store/app-store";
// import { useProjectStore } from "./store/project-store";
// import Sidebar from "./components/sidebar/Sidebar";
// import PreviewPane from "./components/preview/PreviewPane";
// import DeprecationMessage from "./components/messages/DeprecationMessage";
// import { GenerationSettings } from "./components/settings/GenerationSettings";
// import StartPane from "./components/start-pane/StartPane";
// import { Commit } from "./components/commits/types";
// import { createCommit } from "./components/commits/utils";
// import GenerateFromText from "./components/generate-from-text/GenerateFromText";

// function App() {
//   const {
//     // Inputs
//     inputMode,
//     setInputMode,
//     isImportedFromCode,
//     setIsImportedFromCode,
//     referenceImages,
//     setReferenceImages,
//     initialPrompt,
//     setInitialPrompt,

//     head,
//     commits,
//     addCommit,
//     removeCommit,
//     setHead,
//     appendCommitCode,
//     setCommitCode,
//     resetCommits,
//     resetHead,
//     updateVariantStatus,
//     resizeVariants,

//     // Outputs
//     appendExecutionConsole,
//     resetExecutionConsoles,
//   } = useProjectStore();

//   const {
//     disableInSelectAndEditMode,
//     setUpdateInstruction,
//     updateImages,
//     setUpdateImages,
//     appState,
//     setAppState,
//   } = useAppStore();

//   // Settings
//   const [settings, setSettings] = usePersistedState<Settings>(
//     {
//       openAiApiKey: null,
//       openAiBaseURL: null,
//       anthropicApiKey: null,
//       screenshotOneApiKey: null,
//       isImageGenerationEnabled: true,
//       editorTheme: EditorTheme.COBALT,
//       generatedCodeConfig: Stack.HTML_TAILWIND,
//       codeGenerationModel: CodeGenerationModel.CLAUDE_3_5_SONNET_2024_06_20,
//       // Only relevant for hosted version
//       isTermOfServiceAccepted: false,
//     },
//     "setting"
//   );

//   const wsRef = useRef<WebSocket>(null);

//   // Code generation model from local storage or the default value
//   const model =
//     settings.codeGenerationModel || CodeGenerationModel.GPT_4_VISION;

//   const showBetterModelMessage =
//     model !== CodeGenerationModel.GPT_4O_2024_05_13 &&
//     model !== CodeGenerationModel.CLAUDE_3_5_SONNET_2024_06_20 &&
//     appState === AppState.INITIAL;

//   const showSelectAndEditFeature =
//     (model === CodeGenerationModel.GPT_4O_2024_05_13 ||
//       model === CodeGenerationModel.CLAUDE_3_5_SONNET_2024_06_20) &&
//     (settings.generatedCodeConfig === Stack.HTML_TAILWIND ||
//       settings.generatedCodeConfig === Stack.HTML_CSS);

//   // Indicate coding state using the browser tab's favicon and title
//   useBrowserTabIndicator(appState === AppState.CODING);

//   // When the user already has the settings in local storage, newly added keys
//   // do not get added to the settings so if it's falsy, we populate it with the default
//   // value
//   useEffect(() => {
//     if (!settings.generatedCodeConfig) {
//       setSettings((prev) => ({
//         ...prev,
//         generatedCodeConfig: Stack.HTML_TAILWIND,
//       }));
//     }
//   }, [settings.generatedCodeConfig, setSettings]);

//   // Functions
//   const reset = () => {
//     setAppState(AppState.INITIAL);
//     setUpdateInstruction("");
//     setUpdateImages([]);
//     disableInSelectAndEditMode();
//     resetExecutionConsoles();

//     resetCommits();
//     resetHead();

//     // Inputs
//     setInputMode("image");
//     setReferenceImages([]);
//     setIsImportedFromCode(false);
//   };

//   const regenerate = () => {
//     if (head === null) {
//       toast.error(
//         "No current version set. Please contact support via chat or Github."
//       );
//       throw new Error("Regenerate called with no head");
//     }

//     // Retrieve the previous command
//     const currentCommit = commits[head];
//     if (currentCommit.type !== "ai_create") {
//       toast.error("Only the first version can be regenerated.");
//       return;
//     }

//     // Re-run the create
//     if (inputMode === "image" || inputMode === "video") {
//       doCreate(referenceImages, inputMode);
//     } else {
//       // TODO: Fix this
//       doCreateFromText(initialPrompt);
//     }
//   };

//   // Used when the user cancels the code generation
//   const cancelCodeGeneration = () => {
//     wsRef.current?.close?.(USER_CLOSE_WEB_SOCKET_CODE);
//   };

//   // Used for code generation failure as well
//   const cancelCodeGenerationAndReset = (commit: Commit) => {
//     // When the current commit is the first version, reset the entire app state
//     if (commit.type === "ai_create") {
//       reset();
//     } else {
//       // Otherwise, remove current commit from commits
//       removeCommit(commit.hash);

//       // Revert to parent commit
//       const parentCommitHash = commit.parentHash;
//       if (parentCommitHash) {
//         setHead(parentCommitHash);
//       } else {
//         throw new Error("Parent commit not found");
//       }

//       setAppState(AppState.CODE_READY);
//     }
//   };

//   function doGenerateCode(params: CodeGenerationParams) {
//     // Reset the execution console
//     resetExecutionConsoles();

//     // Set the app state to coding during generation
//     setAppState(AppState.CODING);

//     // Merge settings with params
//     const updatedParams = { ...params, ...settings };

//     // Create variants dynamically - start with 4 to handle most cases
//     // Backend will use however many it needs (typically 3)
//     const baseCommitObject = {
//       variants: Array(4).fill(null).map(() => ({ code: "" })),
//     };

//     const commitInputObject =
//       params.generationType === "create"
//         ? {
//             ...baseCommitObject,
//             type: "ai_create" as const,
//             parentHash: null,
//             inputs: params.prompt,
//           }
//         : {
//             ...baseCommitObject,
//             type: "ai_edit" as const,
//             parentHash: head,
//             inputs: params.history
//               ? params.history[params.history.length - 1]
//               : { text: "", images: [] },
//           };

//     // Create a new commit and set it as the head
//     const commit = createCommit(commitInputObject);
//     addCommit(commit);
//     setHead(commit.hash);

//     generateCode(wsRef, updatedParams, {
//       onChange: (token, variantIndex) => {
//         appendCommitCode(commit.hash, variantIndex, token);
//       },
//       onSetCode: (code, variantIndex) => {
//         setCommitCode(commit.hash, variantIndex, code);
//       },
//       onStatusUpdate: (line, variantIndex) => appendExecutionConsole(variantIndex, line),
//       onVariantComplete: (variantIndex) => {
//         console.log(`Variant ${variantIndex} complete event received`);
//         updateVariantStatus(commit.hash, variantIndex, "complete");
//       },
//       onVariantError: (variantIndex, error) => {
//         console.error(`Error in variant ${variantIndex}:`, error);
//         updateVariantStatus(commit.hash, variantIndex, "error", error);
//       },
//       onVariantCount: (count) => {
//         console.log(`Backend is using ${count} variants`);
//         resizeVariants(commit.hash, count);
//       },
//       onCancel: () => {
//         cancelCodeGenerationAndReset(commit);
//       },
//       onComplete: () => {
//         setAppState(AppState.CODE_READY);
//       },
//     });
//   }

//   // Initial version creation
//   function doCreate(referenceImages: string[], inputMode: "image" | "video") {
//     // Reset any existing state
//     reset();

//     // Set the input states
//     setReferenceImages(referenceImages);
//     setInputMode(inputMode);

//     // Kick off the code generation
//     if (referenceImages.length > 0) {
//       doGenerateCode({
//         generationType: "create",
//         inputMode,
//         prompt: { text: "", images: [referenceImages[0]] },
//       });
//     }
//   }

//   function doCreateFromText(text: string) {
//     // Reset any existing state
//     reset();

//     setInputMode("text");
//     setInitialPrompt(text);
//     doGenerateCode({
//       generationType: "create",
//       inputMode: "text",
//       prompt: { text, images: [] },
//     });
//   }

//   // Subsequent updates
//   async function doUpdate(
//     updateInstruction: string,
//     selectedElement?: HTMLElement
//   ) {
//     if (updateInstruction.trim() === "") {
//       toast.error("Please include some instructions for AI on what to update.");
//       return;
//     }

//     if (head === null) {
//       toast.error(
//         "No current version set. Contact support or open a Github issue."
//       );
//       throw new Error("Update called with no head");
//     }

//     let historyTree;
//     try {
//       historyTree = extractHistory(head, commits);
//     } catch {
//       toast.error(
//         "Version history is invalid. This shouldn't happen. Please contact support or open a Github issue."
//       );
//       throw new Error("Invalid version history");
//     }

//     let modifiedUpdateInstruction = updateInstruction;

//     // Send in a reference to the selected element if it exists
//     if (selectedElement) {
//       modifiedUpdateInstruction =
//         updateInstruction +
//         " referring to this element specifically: " +
//         selectedElement.outerHTML;
//     }

//     const updatedHistory = [
//       ...historyTree,
//       { text: modifiedUpdateInstruction, images: updateImages },
//     ];

//     doGenerateCode({
//       generationType: "update",
//       inputMode,
//       prompt:
//         inputMode === "text"
//           ? { text: initialPrompt, images: [] }
//           : { text: "", images: [referenceImages[0]] },
//       history: updatedHistory,
//       isImportedFromCode,
//     });

//     setUpdateInstruction("");
//     setUpdateImages([]);
//   }

//   const handleTermDialogOpenChange = (open: boolean) => {
//     setSettings((s) => ({
//       ...s,
//       isTermOfServiceAccepted: !open,
//     }));
//   };

//   function setStack(stack: Stack) {
//     setSettings((prev) => ({
//       ...prev,
//       generatedCodeConfig: stack,
//     }));
//   }

//   function importFromCode(code: string, stack: Stack) {
//     // Reset any existing state
//     reset();

//     // Set input state
//     setIsImportedFromCode(true);

//     // Set up this project
//     setStack(stack);

//     // Create a new commit and set it as the head
//     const commit = createCommit({
//       type: "code_create",
//       parentHash: null,
//       variants: [{ code }],
//       inputs: null,
//     });
//     addCommit(commit);
//     setHead(commit.hash);

//     // Set the app state
//     setAppState(AppState.CODE_READY);
//   }

//   return (
//     <div className="mt-2 dark:bg-black dark:text-white">
//       {IS_RUNNING_ON_CLOUD && <PicoBadge />}
//       {IS_RUNNING_ON_CLOUD && (
//         <TermsOfServiceDialog
//           open={!settings.isTermOfServiceAccepted}
//           onOpenChange={handleTermDialogOpenChange}
//         />
//       )}
//       <div className="lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-96 lg:flex-col">
//         <div className="flex grow flex-col gap-y-2 overflow-y-auto border-r border-gray-200 bg-white px-6 dark:bg-zinc-950 dark:text-white">
//           {/* Header with access to settings */}
//           <div className="flex items-center justify-between mt-10 mb-2">
//             <h1 className="text-2xl ">Screenshot to Code</h1>
//             <SettingsDialog settings={settings} setSettings={setSettings} />
//           </div>

//           {/* Generation settings like stack and model */}
//           <GenerationSettings settings={settings} setSettings={setSettings} />

//           {/* Show auto updated message when older models are choosen */}
//           {showBetterModelMessage && <DeprecationMessage />}

//           {/* Show tip link until coding is complete */}
//           {/* {appState !== AppState.CODE_READY && <TipLink />} */}

//           {IS_RUNNING_ON_CLOUD && !settings.openAiApiKey && <OnboardingNote />}

//           {appState === AppState.INITIAL && (
//             <GenerateFromText doCreateFromText={doCreateFromText} />
//           )}

//           {/* Rest of the sidebar when we're not in the initial state */}
//           {(appState === AppState.CODING ||
//             appState === AppState.CODE_READY) && (
//             <Sidebar
//               showSelectAndEditFeature={showSelectAndEditFeature}
//               doUpdate={doUpdate}
//               regenerate={regenerate}
//               cancelCodeGeneration={cancelCodeGeneration}
//             />
//           )}
//         </div>
//       </div>

//       <main className="py-2 lg:pl-96">
//         {appState === AppState.INITIAL && (
//           <StartPane
//             doCreate={doCreate}
//             importFromCode={importFromCode}
//             settings={settings}
//           />
//         )}

//         {(appState === AppState.CODING || appState === AppState.CODE_READY) && (
//           <PreviewPane doUpdate={doUpdate} reset={reset} settings={settings} />
//         )}
//       </main>
//     </div>
//   );
// }

// export default App;

























import { useEffect, useRef } from "react";
import { generateCode } from "./generateCode";
import SettingsDialog from "./components/settings/SettingsDialog";
import { AppState, CodeGenerationParams, EditorTheme, Settings } from "./types";
import { IS_RUNNING_ON_CLOUD } from "./config";
import { PicoBadge } from "./components/messages/PicoBadge";
import { OnboardingNote } from "./components/messages/OnboardingNote";
import { usePersistedState } from "./hooks/usePersistedState";
import TermsOfServiceDialog from "./components/TermsOfServiceDialog";
import { USER_CLOSE_WEB_SOCKET_CODE } from "./constants";
import { extractHistory } from "./components/history/utils";
import toast from "react-hot-toast";
import { Stack } from "./lib/stacks";
import { CodeGenerationModel } from "./lib/models";
import useBrowserTabIndicator from "./hooks/useBrowserTabIndicator";
// import TipLink from "./components/messages/TipLink";
import { useAppStore } from "./store/app-store";
import { useProjectStore } from "./store/project-store";
import Sidebar from "./components/sidebar/Sidebar";
import PreviewPane from "./components/preview/PreviewPane";
import DeprecationMessage from "./components/messages/DeprecationMessage";
import { GenerationSettings } from "./components/settings/GenerationSettings";
import StartPane from "./components/start-pane/StartPane";
import { Commit } from "./components/commits/types";
import { createCommit } from "./components/commits/utils";
import GenerateFromText from "./components/generate-from-text/GenerateFromText";

function App() {
  const {
    // Inputs
    inputMode,
    setInputMode,
    isImportedFromCode,
    setIsImportedFromCode,
    referenceImages,
    setReferenceImages,
    initialPrompt,
    setInitialPrompt,

    head,
    commits,
    addCommit,
    removeCommit,
    setHead,
    appendCommitCode,
    setCommitCode,
    resetCommits,
    resetHead,
    updateVariantStatus,
    resizeVariants,

    // Outputs
    appendExecutionConsole,
    resetExecutionConsoles,
  } = useProjectStore();

  const {
    disableInSelectAndEditMode,
    setUpdateInstruction,
    updateImages,
    setUpdateImages,
    appState,
    setAppState,
  } = useAppStore();

  // Settings
  const [settings, setSettings] = usePersistedState<Settings>(
    {
      openAiApiKey: null,
      openAiBaseURL: null,
      anthropicApiKey: null,
      screenshotOneApiKey: null,
      isImageGenerationEnabled: true,
      editorTheme: EditorTheme.COBALT,
      generatedCodeConfig: Stack.HTML_TAILWIND,
      codeGenerationModel: CodeGenerationModel.CLAUDE_3_5_SONNET_2024_06_20,
      // Only relevant for hosted version
      isTermOfServiceAccepted: false,
    },
    "setting"
  );

  const wsRef = useRef<WebSocket>(null);

  // Code generation model from local storage or the default value
  const model =
    settings.codeGenerationModel || CodeGenerationModel.GPT_4_VISION;

  const showBetterModelMessage =
    model !== CodeGenerationModel.GPT_4O_2024_05_13 &&
    model !== CodeGenerationModel.CLAUDE_3_5_SONNET_2024_06_20 &&
    appState === AppState.INITIAL;

  const showSelectAndEditFeature =
    (model === CodeGenerationModel.GPT_4O_2024_05_13 ||
      model === CodeGenerationModel.CLAUDE_3_5_SONNET_2024_06_20) &&
    (settings.generatedCodeConfig === Stack.HTML_TAILWIND ||
      settings.generatedCodeConfig === Stack.HTML_CSS);

  // Indicate coding state using the browser tab's favicon and title
  useBrowserTabIndicator(appState === AppState.CODING);

  // When the user already has the settings in local storage, newly added keys
  // do not get added to the settings so if it's falsy, we populate it with the default
  // value
  useEffect(() => {
    if (!settings.generatedCodeConfig) {
      setSettings((prev) => ({
        ...prev,
        generatedCodeConfig: Stack.HTML_TAILWIND,
      }));
    }
  }, [settings.generatedCodeConfig, setSettings]);

  // Functions
  const reset = () => {
    setAppState(AppState.INITIAL);
    setUpdateInstruction("");
    setUpdateImages([]);
    disableInSelectAndEditMode();
    resetExecutionConsoles();

    resetCommits();
    resetHead();

    // Inputs
    setInputMode("image");
    setReferenceImages([]);
    setIsImportedFromCode(false);
  };

  const regenerate = () => {
    if (head === null) {
      toast.error(
        "No current version set. Please contact support via chat or Github."
      );
      throw new Error("Regenerate called with no head");
    }

    // Retrieve the previous command
    const currentCommit = commits[head];
    if (currentCommit.type !== "ai_create") {
      toast.error("Only the first version can be regenerated.");
      return;
    }

    // Re-run the create
    if (inputMode === "image" || inputMode === "video") {
      doCreate(referenceImages, inputMode);
    } else {
      // TODO: Fix this
      doCreateFromText(initialPrompt);
    }
  };

  // Used when the user cancels the code generation
  const cancelCodeGeneration = () => {
    wsRef.current?.close?.(USER_CLOSE_WEB_SOCKET_CODE);
  };

  // Used for code generation failure as well
  const cancelCodeGenerationAndReset = (commit: Commit) => {
    // When the current commit is the first version, reset the entire app state
    if (commit.type === "ai_create") {
      reset();
    } else {
      // Otherwise, remove current commit from commits
      removeCommit(commit.hash);

      // Revert to parent commit
      const parentCommitHash = commit.parentHash;
      if (parentCommitHash) {
        setHead(parentCommitHash);
      } else {
        throw new Error("Parent commit not found");
      }

      setAppState(AppState.CODE_READY);
    }
  };

  function doGenerateCode(params: CodeGenerationParams) {
    // Reset the execution console
    resetExecutionConsoles();

    // Set the app state to coding during generation
    setAppState(AppState.CODING);

    // Merge settings with params
    const updatedParams = { ...params, ...settings };

    // Create variants dynamically - start with 4 to handle most cases
    // Backend will use however many it needs (typically 3)
    const baseCommitObject = {
      variants: Array(4).fill(null).map(() => ({ code: "" })),
    };

    const commitInputObject =
      params.generationType === "create"
        ? {
            ...baseCommitObject,
            type: "ai_create" as const,
            parentHash: null,
            inputs: params.prompt,
          }
        : {
            ...baseCommitObject,
            type: "ai_edit" as const,
            parentHash: head,
            inputs: params.history
              ? params.history[params.history.length - 1]
              : { text: "", images: [] },
          };

    // Create a new commit and set it as the head
    const commit = createCommit(commitInputObject);
    addCommit(commit);
    setHead(commit.hash);

    generateCode(wsRef, updatedParams, {
      onChange: (token, variantIndex) => {
        appendCommitCode(commit.hash, variantIndex, token);
      },
      onSetCode: (code, variantIndex) => {
        setCommitCode(commit.hash, variantIndex, code);
      },
      onStatusUpdate: (line, variantIndex) => appendExecutionConsole(variantIndex, line),
      onVariantComplete: (variantIndex) => {
        console.log(`Variant ${variantIndex} complete event received`);
        updateVariantStatus(commit.hash, variantIndex, "complete");
      },
      onVariantError: (variantIndex, error) => {
        console.error(`Error in variant ${variantIndex}:`, error);
        updateVariantStatus(commit.hash, variantIndex, "error", error);
      },
      onVariantCount: (count) => {
        console.log(`Backend is using ${count} variants`);
        resizeVariants(commit.hash, count);
      },
      onCancel: () => {
        cancelCodeGenerationAndReset(commit);
      },
      onComplete: () => {
        setAppState(AppState.CODE_READY);
      },
    });
  }

  // Initial version creation
  function doCreate(referenceImages: string[], inputMode: "image" | "video") {
    // Reset any existing state
    reset();

    // Set the input states
    setReferenceImages(referenceImages);
    setInputMode(inputMode);

    // Kick off the code generation
    if (referenceImages.length > 0) {
      doGenerateCode({
        generationType: "create",
        inputMode,
        prompt: { text: "", images: [referenceImages[0]] },
      });
    }
  }

  function doCreateFromText(text: string) {
    // Reset any existing state
    reset();

    setInputMode("text");
    setInitialPrompt(text);
    doGenerateCode({
      generationType: "create",
      inputMode: "text",
      prompt: { text, images: [] },
    });
  }

  // Subsequent updates
  async function doUpdate(
    updateInstruction: string,
    selectedElement?: HTMLElement
  ) {
    if (updateInstruction.trim() === "") {
      toast.error("Please include some instructions for AI on what to update.");
      return;
    }

    if (head === null) {
      toast.error(
        "No current version set. Contact support or open a Github issue."
      );
      throw new Error("Update called with no head");
    }

    let historyTree;
    try {
      historyTree = extractHistory(head, commits);
    } catch {
      toast.error(
        "Version history is invalid. This shouldn't happen. Please contact support or open a Github issue."
      );
      throw new Error("Invalid version history");
    }

    let modifiedUpdateInstruction = updateInstruction;

    // Send in a reference to the selected element if it exists
    if (selectedElement) {
      modifiedUpdateInstruction =
        updateInstruction +
        " referring to this element specifically: " +
        selectedElement.outerHTML;
    }

    const updatedHistory = [
      ...historyTree,
      { text: modifiedUpdateInstruction, images: updateImages },
    ];

    doGenerateCode({
      generationType: "update",
      inputMode,
      prompt:
        inputMode === "text"
          ? { text: initialPrompt, images: [] }
          : { text: "", images: [referenceImages[0]] },
      history: updatedHistory,
      isImportedFromCode,
    });

    setUpdateInstruction("");
    setUpdateImages([]);
  }

  const handleTermDialogOpenChange = (open: boolean) => {
    setSettings((s) => ({
      ...s,
      isTermOfServiceAccepted: !open,
    }));
  };

  function setStack(stack: Stack) {
    setSettings((prev) => ({
      ...prev,
      generatedCodeConfig: stack,
    }));
  }

  function importFromCode(code: string, stack: Stack) {
    // Reset any existing state
    reset();

    // Set input state
    setIsImportedFromCode(true);

    // Set up this project
    setStack(stack);

    // Create a new commit and set it as the head
    const commit = createCommit({
      type: "code_create",
      parentHash: null,
      variants: [{ code }],
      inputs: null,
    });
    addCommit(commit);
    setHead(commit.hash);

    // Set the app state
    setAppState(AppState.CODE_READY);
  }

  return (
    // <div className="bg-red-500 min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-900 dark:via-gray-900 dark:to-black transition-colors duration-300">
    <div className="min-h-screen bg-gradient-to-br from-amber-300 via-orange-400 via-red-500 to-pink-600 dark:from-amber-900 dark:via-orange-900 dark:via-red-900 dark:to-pink-900 transition-colors duration-300">  
    {IS_RUNNING_ON_CLOUD && (
        <div className="relative z-50">
          <PicoBadge />
        </div>
      )}
      
      {IS_RUNNING_ON_CLOUD && (
        <TermsOfServiceDialog
          open={!settings.isTermOfServiceAccepted}
          onOpenChange={handleTermDialogOpenChange}
        />
      )}
      
      {/* Enhanced Sidebar */}
      <div className="lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-96 lg:flex-col">
        <div className="flex grow flex-col gap-y-4 overflow-y-auto border-r border-gray-200/80 bg-white/95 backdrop-blur-sm px-6 py-4 shadow-lg dark:border-gray-700/50 dark:bg-slate-900/95 dark:text-white transition-all duration-300">
          
          {/* Enhanced Header */}
          <div className="flex items-center justify-between pt-6 pb-4 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-sm">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                Quanthm Converter
              </h1>
            </div>
            <div className="transform hover:scale-105 transition-transform duration-200">
              <SettingsDialog settings={settings} setSettings={setSettings} />
            </div>
          </div>

          {/* Enhanced Generation Settings */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-4 border border-blue-100/50 dark:border-blue-800/30">
            <GenerationSettings settings={settings} setSettings={setSettings} />
          </div>

          {/* Enhanced Messages */}
          <div className="space-y-3">
            {showBetterModelMessage && (
              <div className="animate-pulse">
                <DeprecationMessage />
              </div>
            )}

            {IS_RUNNING_ON_CLOUD && !settings.openAiApiKey && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 rounded-lg p-3">
                <OnboardingNote />
              </div>
            )}
          </div>

          {/* Enhanced Content Areas */}
          <div className="flex-1 space-y-4">
            {appState === AppState.INITIAL && (
              <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
                <GenerateFromText doCreateFromText={doCreateFromText} />
              </div>
            )}

            {(appState === AppState.CODING || appState === AppState.CODE_READY) && (
              <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <Sidebar
                  showSelectAndEditFeature={showSelectAndEditFeature}
                  doUpdate={doUpdate}
                  regenerate={regenerate}
                  cancelCodeGeneration={cancelCodeGeneration}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Enhanced Main Content */}
      <main className="lg:pl-96 min-h-screen">
        <div className="p-4 lg:p-6">
          {appState === AppState.INITIAL && (
            <div className="max-w-full">
              <StartPane
                doCreate={doCreate}
                importFromCode={importFromCode}
                settings={settings}
              />
            </div>
          )}

          {(appState === AppState.CODING || appState === AppState.CODE_READY) && (
            <div className="h-[calc(100vh-2rem)] lg:h-[calc(100vh-3rem)] rounded-xl overflow-hidden shadow-xl border border-gray-200/50 dark:border-gray-700/50">
              <PreviewPane doUpdate={doUpdate} reset={reset} settings={settings} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;