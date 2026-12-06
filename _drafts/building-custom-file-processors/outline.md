# Extending NeuroLink: Building Custom File Processors
Reader outcome: Create and register custom file processors to handle proprietary document formats.
1. 01-extend-base-processor (run) — BaseFileProcessor (@juspay/neurolink/processors), createProcessingSummary (@juspay/neurolink/processors)
2. 02-implement-mime-detection (run) — detectMimeType (@juspay/neurolink/processors), isFileTypeSupported (@juspay/neurolink/processors)
3. 03-register-custom-processor (run) — ProcessorRegistry (@juspay/neurolink/processors), getProcessorRegistry (@juspay/neurolink/processors)
4. 04-process-batch-files (compile) — processBatchWithRegistry (@juspay/neurolink/processors), processFileWithRegistry (@juspay/neurolink/processors)
