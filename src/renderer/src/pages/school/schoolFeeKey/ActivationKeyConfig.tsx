import { Button } from "@renderer/shared/ui/Button";
import { Card, CardContent, CardHeader } from "@renderer/shared/ui/Card";
import { toast } from "@renderer/shared/ui/ToastContext";
import { AlertCircle, Check, Copy, KeyRound } from "lucide-react";
import { useEffect, useState } from "react";

export function ActivationKeyConfig({ schoolId }: { schoolId: string }) {
    const [keyInfo, setKeyInfo] = useState<{ hasKeys: boolean; publicKey: string | null; generatedAt: number | null }>({
        hasKeys: false,
        publicKey: null,
        generatedAt: null
    })
    const [isLoading, setIsLoading] = useState(true)
    const [isGenerating, setIsGenerating] = useState(false)
    const [copied, setCopied] = useState(false)

    const fetchKeyInfo = async () => {
        try {
            const res = await window.api.school.getSigningKeyInfo(schoolId)
            if (res?.ok) setKeyInfo(res.data)
        } catch (_err) {
            toast.error('Failed to load key info')
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchKeyInfo()
    }, [schoolId])

    const handleGenerate = async (force = false) => {
        if (force) {
            const confirm = window.confirm(
                "WARNING: Regenerating keys will break all previously issued offline codes unless you also update the public key in the online DailyGrades portal. Are you sure?"
            )
            if (!confirm) return
        }

        setIsGenerating(true)
        try {
            const res = await window.api.school.generateSigningKeys({ schoolId, force })
            if (res?.ok) {
                toast.success(force ? 'Keys regenerated successfully!' : 'Keys generated successfully!')
                fetchKeyInfo()
            } else {
                toast.error(res?.message || 'Could not generate keys')
            }
        } catch (_err) {
            toast.error('Error generating keys')
        } finally {
            setIsGenerating(false)
        }
    }

    // Strips PEM wrapper & whitespace to extract raw Base64 string
    // const cleanPublicKey = keyInfo.publicKey
    //     ?.replace(/-----BEGIN PUBLIC KEY-----/g, '')
    //     ?.replace(/-----END PUBLIC KEY-----/g, '')
    //     ?.replace(/\s+/g, '') || ''

    const handleCopy = () => {
        // if (!cleanPublicKey) return
            if (!keyInfo.publicKey) return
        navigator.clipboard.writeText(keyInfo.publicKey)
        setCopied(true)
        toast.success('Public key copied to clipboard!')
        setTimeout(() => setCopied(false), 2000)
    }

    if (isLoading) return <div className="p-6 text-sm text-muted">Loading key status...</div>

    return (
        <Card>
            <CardHeader 
                title="DailyGrades Activation Keys" 
                action={
                    <Button 
                        size="sm" 
                        variant={keyInfo.hasKeys ? "outline" : "primary"}
                        onClick={() => handleGenerate(keyInfo.hasKeys)}
                        isLoading={isGenerating}
                        leftIcon={<KeyRound size={14} />}
                    >
                        {keyInfo.hasKeys ? 'Regenerate Keys (Danger)' : 'Generate Keys'}
                    </Button>
                }
            />
            <CardContent>
                <div className="flex flex-col gap-4 py-2">
                    <p className="text-sm text-muted">
                        This Key generation is used to connect the Daily Grades online application with the offline application.
                        These cryptographic keys are used to digitally sign student activation codes. 
                    </p>
                    
                    {keyInfo.hasKeys ? (
                        <div className="bg-surface-raised p-4 rounded-lg border border-border flex flex-col gap-3">
                            <div>
                                <p className="text-[11px] !font-bold text-muted uppercase tracking-wider !mb-1">
                                    Public Key (Register this online)
                                </p>
                                <div className="flex items-center justify-between gap-2 p-3 bg-background border border-border-soft rounded font-mono text-xs shadow-inner">
                                    <span className="break-all text-body select-all font-medium">
                                        {keyInfo.publicKey}
                                    </span>
                                    <Button 
                                        size="sm" 
                                        variant="ghost" 
                                        className="shrink-0 h-7 px-2"
                                        onClick={handleCopy}
                                        title="Copy Public Key"
                                    >
                                        {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                                    </Button>
                                </div>
                            </div>
                            <div>
                                <p className="text-[11px] !font-bold text-muted uppercase tracking-wider !mb-1">Generated On</p>
                                <p className="text-sm !font-semibold text-heading">
                                    {keyInfo.generatedAt ? new Date(keyInfo.generatedAt).toLocaleString() : 'Unknown'}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="p-6 rounded-lg border border-dashed border-border bg-surface-raised text-warning text-center">
                            <AlertCircle size={24} className="mx-auto !mb-2 opacity-80" />
                            <p className="text-sm !font-medium">Keys have not been generated yet.</p>
                            <p className="text-xs !mt-1 opacity-80">You cannot generate student activation codes until keys are created. </p>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}