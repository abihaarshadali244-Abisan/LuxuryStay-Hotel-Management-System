import Service from "../models/Service.js";

const SERVICE_ALLOWED_FIELDS = [
    "serviceName",
    "category",
    "description",
    "price",
    "availability",
    "duration",
    "image",
];

const pickFields = (source, fields) => {
    const out = {};
    fields.forEach((field) => {
        if (source[field] !== undefined) out[field] = source[field];
    });
    return out;
};

// 1. CREATE SERVICE
export const createService = async (req, res) => {
    try {
        const service = await Service.create(pickFields(req.body, SERVICE_ALLOWED_FIELDS));

        res.status(201).json({
            success: true,
            message: "Hotel service created successfully!",
            service,
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};


// 2. GET ALL SERVICES
export const getAllServices = async (req, res) => {
    try {
        const services = await Service.find();

        res.status(200).json({
            success: true,
            totalServices: services.length,
            services,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// 3. GET SINGLE SERVICE
export const getServiceById = async (req, res) => {
    try {
        const service = await Service.findById(req.params.id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found!",
            });
        }

        res.status(200).json({
            success: true,
            service,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// 4. UPDATE SERVICE
export const updateService = async (req, res) => {
    try {
        const service = await Service.findByIdAndUpdate(
            req.params.id,
            { $set: pickFields(req.body, SERVICE_ALLOWED_FIELDS) },
            { returnDocument: "after", runValidators: true }
        );

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found!",
            });
        }

        res.status(200).json({
            success: true,
            message: "Service updated successfully!",
            service,
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};


// 5. DELETE SERVICE
export const deleteService = async (req, res) => {
    try {
        const service = await Service.findByIdAndDelete(req.params.id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found!",
            });
        }

        res.status(200).json({
            success: true,
            message: "Service deleted successfully!",
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};