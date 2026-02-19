import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { processFile, type ParseResult } from '@/lib/parsers';

export const DropZone: React.FC = () => {
    const [results, setResults] = useState<ParseResult[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        setIsProcessing(true);
        setResults([]); // Clear previous results

        const processingPromises = acceptedFiles.map(file => processFile(file));
        const processedResults = await Promise.all(processingPromises);

        setResults(processedResults);
        setIsProcessing(false);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

    return (
        <div className="w-full max-w-2xl mx-auto mt-10">
            <div
                {...getRootProps()}
                className={cn(
                    "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors duration-200 ease-in-out",
                    isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"
                )}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center gap-4">
                    <div className="p-4 rounded-full bg-muted">
                        <UploadCloud className="w-10 h-10 text-muted-foreground" />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-xl font-semibold tracking-tight">
                            {isDragActive ? "Drop files here" : "Upload LinkedIn Exports"}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            Drag & drop your Connections.csv, Content/Posts.csv, etc. here, or click to select.
                        </p>
                    </div>
                </div>
            </div>

            {isProcessing && (
                <div className="flex items-center justify-center p-4 mt-4 text-sm text-muted-foreground animate-pulse">
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing files...
                </div>
            )}

            {results.length > 0 && (
                <div className="mt-8 space-y-3">
                    <h4 className="text-sm font-medium text-foreground">Import Results</h4>
                    {results.map((res, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 border rounded-lg bg-card">
                            <div className="flex items-center gap-3">
                                {res.status === 'success' ? (
                                    <CheckCircle className="w-5 h-5 text-green-500" />
                                ) : (
                                    <AlertCircle className="w-5 h-5 text-red-500" />
                                )}
                                <span className="text-sm font-medium">{res.file}</span>
                            </div>
                            <div className="text-sm text-muted-foreground">
                                {res.status === 'success' ? `${res.count} records` : res.error}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
