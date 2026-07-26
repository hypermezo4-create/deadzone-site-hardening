type DisabledOperation = (...args: unknown[]) => Promise<Record<string, unknown>[]>;
type DisabledModel = Record<string, DisabledOperation>;
type DisabledDataClient = Record<string, DisabledModel>;

const disabled: DisabledOperation = async () => {
    throw new Error("This website build does not enable private content management features.");
};

function createModel(): DisabledModel {
    return new Proxy({} as DisabledModel, {
        get() {
            return disabled;
        },
    });
}

const dataClient: DisabledDataClient = new Proxy({} as DisabledDataClient, {
    get() {
        return createModel();
    },
});

export { dataClient };
export default dataClient;
